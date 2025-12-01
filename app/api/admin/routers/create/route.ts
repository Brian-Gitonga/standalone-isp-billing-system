import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// Helper function to verify admin session
async function verifyAdminSession(sessionToken: string) {
  const { data: session, error } = await supabaseAdmin
    .from('admin_sessions')
    .select(`
      *,
      admin_user:admin_users(*)
    `)
    .eq('session_token', sessionToken)
    .gt('expires_at', new Date().toISOString())
    .single();

  if (error || !session || !session.admin_user?.is_active) {
    return null;
  }

  return session;
}

export async function POST(request: NextRequest) {
  try {
    // Get authorization header
    const authHeader = request.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Authorization required' },
        { status: 401 }
      );
    }

    const sessionToken = authHeader.replace('Bearer ', '');
    
    // Verify admin session
    const session = await verifyAdminSession(sessionToken);
    if (!session) {
      return NextResponse.json(
        { error: 'Invalid or expired admin session' },
        { status: 401 }
      );
    }

    // Get request body
    const { email, password, business_name, phone_number, portal_slug } = await request.json();

    // Validate required fields
    if (!email || !password || !business_name) {
      return NextResponse.json(
        { error: 'Email, password, and business name are required' },
        { status: 400 }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      );
    }

    // Create user with Supabase Auth Admin API
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email since admin is creating
    });

    if (authError) {
      console.error('Auth error creating user:', authError);
      return NextResponse.json(
        { error: authError.message || 'Failed to create user account' },
        { status: 400 }
      );
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'Failed to create user account' },
        { status: 500 }
      );
    }

    // Create profile for the new router account
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .insert({
        id: authData.user.id,
        phone_number: phone_number || null,
        business_name: business_name,
        portal_slug: portal_slug || null,
        commission_rate: 0, // No commission for individual owner model
        payout_frequency: 'weekly',
        minimum_payout: 1000,
      });

    if (profileError) {
      console.error('Profile creation error:', profileError);
      // Try to clean up the auth user if profile creation fails
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      return NextResponse.json(
        { error: 'Failed to create router profile' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Router account created successfully',
      router: {
        id: authData.user.id,
        email: authData.user.email,
        business_name,
        phone_number,
        portal_slug,
      },
    });

  } catch (error) {
    console.error('Error creating router:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

