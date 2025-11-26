import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getDishes, getAvailableDishes, createDish, searchDishes } from "@/lib/dishes"

export async function GET(request: NextRequest) {
    try {
        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const available = searchParams.get("available")
        const search = searchParams.get("search")

        let dishes
        if (search) {
            dishes = await searchDishes(session.user.id, search)
        } else if (available === "true") {
            dishes = await getAvailableDishes(session.user.id)
        } else {
            dishes = await getDishes(session.user.id)
        }

        return NextResponse.json(dishes)
    } catch (error) {
        console.error("Error fetching dishes:", error)
        return NextResponse.json({ error: "Failed to fetch dishes" }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()

        if (!body.name || body.price === undefined) {
            return NextResponse.json({ error: "Name and price are required" }, { status: 400 })
        }

        const dish = await createDish({
            ...body,
            user_id: session.user.id,
        })

        if (!dish) {
            return NextResponse.json({ error: "Failed to create dish" }, { status: 500 })
        }

        return NextResponse.json(dish, { status: 201 })
    } catch (error) {
        console.error("Error creating dish:", error)
        return NextResponse.json({ error: "Failed to create dish" }, { status: 500 })
    }
}

