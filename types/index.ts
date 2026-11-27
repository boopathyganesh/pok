export interface Order {
    id: string
    customer_name: string
    customer_email?: string
    customer_phone: string
    items: OrderItem[]
    total: number
    status: 'pending' | 'processing' | 'completed' | 'cancelled'
    notes?: string
    created_at: string
    updated_at: string
    user_id: string
}

export interface OrderItem {
    id: string
    name: string
    quantity: number
    price: number
    dish_id?: string
}

export interface DashboardStats {
    totalOrders: number
    pendingOrders: number
    completedOrders: number
    totalRevenue: number
}

export interface Dish {
    id: string
    name: string
    description?: string
    price: number
    image_url?: string
    category: string
    is_available: boolean
    user_id: string
    created_at: string
    updated_at: string
}

export interface Investment {
    id: string
    name: string
    amount: number
    purchase_date: string
    payment_mode: 'cash' | 'upi' | 'card' | 'other'
    paid_by: 'chitra' | 'santhiya' | 'other'
    notes?: string
    user_id: string
    created_at: string
    updated_at: string
}
