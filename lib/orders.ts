import { createClient } from "@supabase/supabase-js"
import { Order, DashboardStats } from "@/types"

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

export async function getOrders(userId: string): Promise<Order[]> {
    const { data, error } = await supabaseAdmin
        .from("orders")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })

    if (error) {
        console.error("Error fetching orders:", error)
        return []
    }

    return data || []
}

export async function getOrderById(id: string, userId: string): Promise<Order | null> {
    const { data, error } = await supabaseAdmin
        .from("orders")
        .select("*")
        .eq("id", id)
        .eq("user_id", userId)
        .single()

    if (error) {
        console.error("Error fetching order:", error)
        return null
    }

    return data
}

export async function createOrder(
    orderData: Omit<Order, "id" | "created_at" | "updated_at">
): Promise<Order | null> {
    const { data, error } = await supabaseAdmin
        .from("orders")
        .insert({
            customer_name: orderData.customer_name,
            customer_email: orderData.customer_email,
            customer_phone: orderData.customer_phone,
            items: orderData.items,
            total: orderData.total,
            status: orderData.status,
            notes: orderData.notes || null,
            user_id: orderData.user_id,
        })
        .select()
        .single()

    if (error) {
        console.error("Error creating order:", error)
        return null
    }

    return data
}

export async function updateOrderStatus(
    id: string,
    status: Order["status"],
    userId: string
): Promise<Order | null> {
    const { data, error } = await supabaseAdmin
        .from("orders")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("user_id", userId)
        .select()
        .single()

    if (error) {
        console.error("Error updating order status:", error)
        return null
    }

    return data
}

export async function deleteOrder(id: string, userId: string): Promise<boolean> {
    const { error } = await supabaseAdmin
        .from("orders")
        .delete()
        .eq("id", id)
        .eq("user_id", userId)

    if (error) {
        console.error("Error deleting order:", error)
        return false
    }

    return true
}

export async function getDashboardStats(userId: string): Promise<DashboardStats> {
    const { data: orders, error } = await supabaseAdmin
        .from("orders")
        .select("status, total")
        .eq("user_id", userId)

    if (error || !orders) {
        console.error("Error fetching dashboard stats:", error)
        return {
            totalOrders: 0,
            pendingOrders: 0,
            completedOrders: 0,
            totalRevenue: 0,
        }
    }

    const totalOrders = orders.length
    const pendingOrders = orders.filter((o) => o.status === "pending").length
    const completedOrders = orders.filter((o) => o.status === "completed").length
    const totalRevenue = orders
        .filter((o) => o.status !== "cancelled")
        .reduce((sum, o) => sum + Number(o.total), 0)

    return {
        totalOrders,
        pendingOrders,
        completedOrders,
        totalRevenue,
    }
}

export async function getRecentOrders(userId: string, limit: number = 5): Promise<Order[]> {
    const { data, error } = await supabaseAdmin
        .from("orders")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(limit)

    if (error) {
        console.error("Error fetching recent orders:", error)
        return []
    }

    return data || []
}
