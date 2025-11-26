import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getDishById, updateDish, deleteDish } from "@/lib/dishes"

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await params
        const dish = await getDishById(id, session.user.id)

        if (!dish) {
            return NextResponse.json({ error: "Dish not found" }, { status: 404 })
        }

        return NextResponse.json(dish)
    } catch (error) {
        console.error("Error fetching dish:", error)
        return NextResponse.json({ error: "Failed to fetch dish" }, { status: 500 })
    }
}

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await params
        const body = await request.json()

        const dish = await updateDish(id, session.user.id, body)

        if (!dish) {
            return NextResponse.json({ error: "Dish not found" }, { status: 404 })
        }

        return NextResponse.json(dish)
    } catch (error) {
        console.error("Error updating dish:", error)
        return NextResponse.json({ error: "Failed to update dish" }, { status: 500 })
    }
}

export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { id } = await params
        const success = await deleteDish(id, session.user.id)

        if (!success) {
            return NextResponse.json({ error: "Dish not found" }, { status: 404 })
        }

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Error deleting dish:", error)
        return NextResponse.json({ error: "Failed to delete dish" }, { status: 500 })
    }
}

