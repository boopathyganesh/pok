import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { getInvestmentById, updateInvestment, deleteInvestment } from "@/lib/investments"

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
        const investment = await getInvestmentById(id)

        if (!investment) {
            return NextResponse.json({ error: "Investment not found" }, { status: 404 })
        }

        return NextResponse.json(investment)
    } catch (error) {
        console.error("Error fetching investment:", error)
        return NextResponse.json({ error: "Failed to fetch investment" }, { status: 500 })
    }
}

export async function PUT(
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

        const investment = await updateInvestment(id, body)

        if (!investment) {
            return NextResponse.json({ error: "Failed to update investment" }, { status: 500 })
        }

        return NextResponse.json(investment)
    } catch (error) {
        console.error("Error updating investment:", error)
        return NextResponse.json({ error: "Failed to update investment" }, { status: 500 })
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
        const success = await deleteInvestment(id)

        if (!success) {
            return NextResponse.json({ error: "Failed to delete investment" }, { status: 500 })
        }

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error("Error deleting investment:", error)
        return NextResponse.json({ error: "Failed to delete investment" }, { status: 500 })
    }
}

