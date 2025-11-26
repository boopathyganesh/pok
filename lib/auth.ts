import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Credentials from "next-auth/providers/credentials"
import { createClient } from "@supabase/supabase-js"

// Create Supabase admin client with service role (bypasses RLS)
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

export const { handlers, signIn, signOut, auth } = NextAuth({
    providers: [
        Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        }),
        Credentials({
            name: "credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    return null
                }

                // Authenticate with Supabase Auth
                const { data, error } = await supabaseAdmin.auth.signInWithPassword({
                    email: credentials.email as string,
                    password: credentials.password as string,
                })

                if (error || !data.user) {
                    console.error("Supabase auth error:", error?.message)
                    return null
                }

                // Sync user to app_users table
                const dbUser = await syncUserToDatabase({
                    id: data.user.id,
                    email: data.user.email!,
                    name: data.user.user_metadata?.full_name || data.user.email?.split("@")[0],
                    image: data.user.user_metadata?.avatar_url,
                })

                return {
                    id: dbUser?.id || data.user.id,
                    email: data.user.email,
                    name: data.user.user_metadata?.full_name || data.user.email?.split("@")[0],
                    image: data.user.user_metadata?.avatar_url,
                }
            },
        }),
    ],
    session: {
        strategy: "jwt",
    },
    pages: {
        signIn: "/login",
        error: "/login",
    },
    callbacks: {
        async signIn({ user, account }) {
            // Sync user to database on OAuth sign in
            if (account?.provider === "google" && user.email) {
                const dbUser = await syncUserToDatabase({
                    id: user.id!,
                    email: user.email,
                    name: user.name || undefined,
                    image: user.image || undefined,
                })
                // Update the user id to match the database
                if (dbUser) {
                    user.id = dbUser.id
                }
            }
            return true
        },
        async jwt({ token, user, account }) {
            if (user) {
                token.id = user.id
                token.email = user.email
                token.name = user.name
                token.picture = user.image
            }
            if (account) {
                token.accessToken = account.access_token
                token.provider = account.provider
            }
            return token
        },
        async session({ session, token }) {
            if (session.user && token.email) {
                // Get the actual user ID from database by email
                const dbUser = await getUserByEmail(token.email as string)
                if (dbUser) {
                    session.user.id = dbUser.id
                } else {
                    session.user.id = token.id as string
                }
                session.user.email = token.email as string
                session.user.name = token.name as string
                session.user.image = token.picture as string
            }
            return session
        },
    },
    trustHost: true,
    debug: process.env.NODE_ENV === "development",
})

// Get user by email
async function getUserByEmail(email: string) {
    try {
        const { data } = await supabaseAdmin
            .from("app_users")
            .select("id, email, name, image")
            .eq("email", email)
            .single()
        return data
    } catch {
        return null
    }
}

// Helper function to sync user to database
async function syncUserToDatabase(user: {
    id: string
    email: string
    name?: string
    image?: string
}) {
    try {
        // First check if user exists by email (not by ID)
        const { data: existingUser } = await supabaseAdmin
            .from("app_users")
            .select("id, email")
            .eq("email", user.email)
            .single()

        if (existingUser) {
            // User with this email exists - update their info but keep their ID
            const { data, error } = await supabaseAdmin
                .from("app_users")
                .update({
                    name: user.name,
                    image: user.image,
                    updated_at: new Date().toISOString(),
                })
                .eq("email", user.email)
                .select()
                .single()

            if (error) {
                console.error("Error updating user:", error)
            }
            return data || existingUser
        } else {
            // No user with this email - create new
            const { data, error } = await supabaseAdmin
                .from("app_users")
                .insert({
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    image: user.image,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                })
                .select()
                .single()

            if (error) {
                console.error("Error creating user:", error)
                return null
            }
            return data
        }
    } catch (err) {
        console.error("Error in syncUserToDatabase:", err)
        return null
    }
}
