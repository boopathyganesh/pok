import { createClient } from "@supabase/supabase-js"
import { Dish } from "@/types"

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

export async function getDishes(userId: string): Promise<Dish[]> {
    const { data, error } = await supabaseAdmin
        .from("dishes")
        .select("*")
        .eq("user_id", userId)
        .order("category", { ascending: true })
        .order("name", { ascending: true })

    if (error) {
        console.error("Error fetching dishes:", error)
        return []
    }

    return data || []
}

export async function getAvailableDishes(userId: string): Promise<Dish[]> {
    const { data, error } = await supabaseAdmin
        .from("dishes")
        .select("*")
        .eq("user_id", userId)
        .eq("is_available", true)
        .order("category", { ascending: true })
        .order("name", { ascending: true })

    if (error) {
        console.error("Error fetching available dishes:", error)
        return []
    }

    return data || []
}

export async function getDishById(id: string, userId: string): Promise<Dish | null> {
    const { data, error } = await supabaseAdmin
        .from("dishes")
        .select("*")
        .eq("id", id)
        .eq("user_id", userId)
        .single()

    if (error) {
        console.error("Error fetching dish:", error)
        return null
    }

    return data
}

export async function createDish(
    dishData: Omit<Dish, "id" | "created_at" | "updated_at">
): Promise<Dish | null> {
    const { data, error } = await supabaseAdmin
        .from("dishes")
        .insert({
            name: dishData.name,
            description: dishData.description || null,
            price: dishData.price,
            image_url: dishData.image_url || null,
            category: dishData.category || "main",
            is_available: dishData.is_available ?? true,
            user_id: dishData.user_id,
        })
        .select()
        .single()

    if (error) {
        console.error("Error creating dish:", error)
        return null
    }

    return data
}

export async function updateDish(
    id: string,
    userId: string,
    updates: Partial<Omit<Dish, "id" | "created_at" | "updated_at" | "user_id">>
): Promise<Dish | null> {
    const { data, error } = await supabaseAdmin
        .from("dishes")
        .update({
            ...updates,
            updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("user_id", userId)
        .select()
        .single()

    if (error) {
        console.error("Error updating dish:", error)
        return null
    }

    return data
}

export async function deleteDish(id: string, userId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
        .from("dishes")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)

    if (error) {
        console.error("Error deleting dish:", error)
        return false
    }

    return true
}

export async function searchDishes(userId: string, query: string): Promise<Dish[]> {
    const { data, error } = await supabaseAdmin
        .from("dishes")
        .select("*")
        .eq("user_id", userId)
        .eq("is_available", true)
        .ilike("name", `%${query}%`)
        .order("name", { ascending: true })
        .limit(20)

    if (error) {
        console.error("Error searching dishes:", error)
        return []
    }

    return data || []
}

