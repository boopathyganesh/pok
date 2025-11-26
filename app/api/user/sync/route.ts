import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)

export async function POST() {
  try {
    const session = await auth()

    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Check if user exists by email (not by ID)
    const { data: existingUser } = await supabaseAdmin
      .from("app_users")
      .select("id, email")
      .eq("email", session.user.email)
      .single()

    if (existingUser) {
      // Update existing user (keep their ID)
      const { error } = await supabaseAdmin
        .from("app_users")
        .update({
          name: session.user.name,
          image: session.user.image,
          updated_at: new Date().toISOString(),
        })
        .eq("email", session.user.email)

      if (error) {
        console.error("Error updating user:", error)
        return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
      }

      return NextResponse.json({ message: "User updated", id: existingUser.id })
    } else {
      // Create new user
      const { data, error } = await supabaseAdmin
        .from("app_users")
        .insert({
          id: session.user.id,
          email: session.user.email,
          name: session.user.name,
          image: session.user.image,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (error) {
        console.error("Error creating user:", error)
        return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
      }

      return NextResponse.json({ message: "User created", id: data.id })
    }
  } catch (error) {
    console.error("Error syncing user:", error)
    return NextResponse.json({ error: "Failed to sync user" }, { status: 500 })
  }
}
