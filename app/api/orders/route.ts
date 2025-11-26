import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getOrders, getRecentOrders, createOrder } from "@/lib/orders"

export async function GET(request: NextRequest) {
    try {
        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const limit = searchParams.get("limit")

        let orders
        if (limit) {
            orders = await getRecentOrders(session.user.id, parseInt(limit))
        } else {
            orders = await getOrders(session.user.id)
        }

        return NextResponse.json(orders)
    } catch (error) {
        console.error("Error fetching orders:", error)
        return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()

        const order = await createOrder({
            ...body,
            user_id: session.user.id,
        })

        if (!order) {
            return NextResponse.json({ error: "Failed to create order" }, { status: 500 })
        }

        return NextResponse.json(order, { status: 201 })
    } catch (error) {
        console.error("Error creating order:", error)
        return NextResponse.json({ error: "Failed to create order" }, { status: 500 })
    }
}

