"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DashboardStats, Order } from "@/types"
import {
    TrendingUp,
    Clock,
    CheckCircle2,
    IndianRupee,
    ArrowUpRight,
    Package
} from "lucide-react"
import Link from "next/link"

const statusBadgeVariant = {
    pending: "warning",
    processing: "info",
    completed: "success",
    cancelled: "destructive",
} as const

export default function DashboardPage() {
    const { data: session } = useSession()
    const [stats, setStats] = useState<DashboardStats | null>(null)
    const [recentOrders, setRecentOrders] = useState<Order[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function loadData() {
            if (!session?.user?.id) return

            try {
                const [statsRes, ordersRes] = await Promise.all([
                    fetch(`/api/orders/stats`),
                    fetch(`/api/orders?limit=5`),
                ])

                if (statsRes.ok) {
                    const statsData = await statsRes.json()
                    setStats(statsData)
                }

                if (ordersRes.ok) {
                    const ordersData = await ordersRes.json()
                    setRecentOrders(ordersData)
                }
            } catch (error) {
                console.error("Error loading dashboard data:", error)
            } finally {
                setLoading(false)
            }
        }

        if (session?.user?.id) {
            loadData()
        }
    }, [session?.user?.id])

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
            </div>
        )
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
                <p className="text-muted-foreground">
                    Welcome back, {session?.user?.name || "User"}! Here&apos;s an overview of your orders.
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="relative overflow-hidden">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-4">
                        <div className="h-full w-full rounded-full bg-gradient-to-br from-violet-500/20 to-fuchsia-500/20" />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Total Orders
                        </CardTitle>
                        <TrendingUp className="h-4 w-4 text-violet-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats?.totalOrders || 0}</div>
                        <div className="mt-1 flex items-center text-xs text-muted-foreground">
                            All time orders
                        </div>
                    </CardContent>
                </Card>

                <Card className="relative overflow-hidden">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-4">
                        <div className="h-full w-full rounded-full bg-gradient-to-br from-amber-500/20 to-orange-500/20" />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Pending
                        </CardTitle>
                        <Clock className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats?.pendingOrders || 0}</div>
                        <div className="mt-1 flex items-center text-xs text-muted-foreground">
                            Awaiting processing
                        </div>
                    </CardContent>
                </Card>

                <Card className="relative overflow-hidden">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-4">
                        <div className="h-full w-full rounded-full bg-gradient-to-br from-emerald-500/20 to-teal-500/20" />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Completed
                        </CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold">{stats?.completedOrders || 0}</div>
                        <div className="mt-1 flex items-center text-xs text-muted-foreground">
                            Successfully delivered
                        </div>
                    </CardContent>
                </Card>

                <Card className="relative overflow-hidden">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-4">
                        <div className="h-full w-full rounded-full bg-gradient-to-br from-blue-500/20 to-indigo-500/20" />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Revenue
                        </CardTitle>
                        <IndianRupee className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold flex items-center">
                            <IndianRupee className="h-6 w-6" />{(stats?.totalRevenue || 0).toFixed(2)}
                        </div>
                        <div className="mt-1 flex items-center text-xs text-muted-foreground">
                            Total earnings
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Orders */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Recent Orders</CardTitle>
                        <CardDescription>Latest orders from your customers</CardDescription>
                    </div>
                    <Link
                        href="/history"
                        className="text-sm font-medium text-violet-500 hover:text-violet-600 hover:underline"
                    >
                        View all →
                    </Link>
                </CardHeader>
                <CardContent>
                    {recentOrders.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <Package className="mb-4 h-12 w-12 text-muted-foreground/50" />
                            <h3 className="text-lg font-medium">No orders yet</h3>
                            <p className="text-sm text-muted-foreground">
                                Create your first order to get started
                            </p>
                            <Link
                                href="/order"
                                className="mt-4 text-sm font-medium text-violet-500 hover:text-violet-600"
                            >
                                Create Order →
                            </Link>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Order ID</TableHead>
                                    <TableHead>Customer</TableHead>
                                    <TableHead>Items</TableHead>
                                    <TableHead>Total</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Date</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentOrders.map((order) => (
                                    <TableRow key={order.id}>
                                        <TableCell className="font-mono text-xs">
                                            {order.id.slice(0, 8)}...
                                        </TableCell>
                                        <TableCell>
                                            <div>
                                                <div className="font-medium">{order.customer_name}</div>
                                                {order.customer_email && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {order.customer_email}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>{order.items?.length || 0} item(s)</TableCell>
                                        <TableCell>₹{Number(order.total).toFixed(2)}</TableCell>
                                        <TableCell>
                                            <Badge variant={statusBadgeVariant[order.status]}>
                                                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right text-sm text-muted-foreground">
                                            <div>{new Date(order.created_at).toLocaleDateString()}</div>
                                            <div className="text-xs">{new Date(order.created_at).toLocaleTimeString()}</div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
