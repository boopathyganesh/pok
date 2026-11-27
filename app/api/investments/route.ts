import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getInvestments, createInvestment } from "@/lib/investments"

export async function GET(request: NextRequest) {
    try {
        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const investments = await getInvestments()

        return NextResponse.json(investments)
    } catch (error) {
        console.error("Error fetching investments:", error)
        return NextResponse.json({ error: "Failed to fetch investments" }, { status: 500 })
    }
}

export async function POST(request: NextRequest) {
    try {
        const session = await auth()

        if (!session?.user?.id) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const body = await request.json()

        const investment = await createInvestment({
            ...body,
            user_id: session.user.id,
        })

        if (!investment) {
            return NextResponse.json({ error: "Failed to create investment" }, { status: 500 })
        }

        return NextResponse.json(investment, { status: 201 })
    } catch (error) {
        console.error("Error creating investment:", error)
        return NextResponse.json({ error: "Failed to create investment" }, { status: 500 })
    }
}

