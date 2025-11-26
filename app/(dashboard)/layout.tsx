"use client"

import { Sidebar } from "@/components/sidebar"
import { signOut, useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect } from "react"

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode
}) {
    const { data: session, status } = useSession()
    const router = useRouter()

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login")
        }
    }, [status, router])

    const handleSignOut = async () => {
        await signOut({ callbackUrl: "/login" })
    }

    if (status === "loading") {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <div className="flex flex-col items-center gap-4">
                    <div className="h-10 w-10 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
                    <p className="text-sm text-muted-foreground">Loading...</p>
                </div>
            </div>
        )
    }

    if (status === "unauthenticated") {
        return null
    }

    return (
        <div className="min-h-screen bg-background">
            <Sidebar onSignOut={handleSignOut} />
            <main className="lg:pl-72">
                <div className="min-h-screen p-4 pt-20 lg:p-8 lg:pt-8">
                    {children}
                </div>
            </main>
        </div>
    )
}

