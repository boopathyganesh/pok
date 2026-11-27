import { createClient } from "@supabase/supabase-js"
import { Investment } from "@/types"

// Create Supabase client
const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

// Create admin client for server-side operations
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

export async function getInvestments(): Promise<Investment[]> {
    const { data, error } = await supabaseAdmin
        .from("investments")
        .select("*")
        .order("purchase_date", { ascending: false })

    if (error) {
        console.error("Error fetching investments:", error)
        return []
    }

    return data || []
}

export async function getInvestmentById(id: string): Promise<Investment | null> {
    const { data, error } = await supabaseAdmin
        .from("investments")
        .select("*")
        .eq("id", id)
        .single()

    if (error) {
        console.error("Error fetching investment:", error)
        return null
    }

    return data
}

export async function createInvestment(
    investmentData: Omit<Investment, "id" | "created_at" | "updated_at">
): Promise<Investment | null> {
    const { data, error } = await supabaseAdmin
        .from("investments")
        .insert({
            name: investmentData.name,
            amount: investmentData.amount,
            purchase_date: investmentData.purchase_date,
            payment_mode: investmentData.payment_mode,
            paid_by: investmentData.paid_by,
            notes: investmentData.notes || null,
            user_id: investmentData.user_id,
        })
        .select()
        .single()

    if (error) {
        console.error("Error creating investment:", error)
        return null
    }

    return data
}

export async function updateInvestment(
    id: string,
    investmentData: Partial<Omit<Investment, "id" | "user_id" | "created_at" | "updated_at">>
): Promise<Investment | null> {
    const { data, error } = await supabaseAdmin
        .from("investments")
        .update({ ...investmentData, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single()

    if (error) {
        console.error("Error updating investment:", error)
        return null
    }

    return data
}

export async function deleteInvestment(id: string): Promise<boolean> {
    const { error } = await supabaseAdmin
        .from("investments")
        .delete()
        .eq("id", id)

    if (error) {
        console.error("Error deleting investment:", error)
        return false
    }

    return true
}

