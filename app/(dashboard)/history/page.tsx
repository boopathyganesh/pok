"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Order } from "@/types"
import { Search, Filter, RefreshCw, Eye, Package } from "lucide-react"

const statusBadgeVariant = {
    pending: "warning",
    processing: "info",
    completed: "success",
    cancelled: "destructive",
} as const

const statusOptions = [
    { value: "all", label: "All Status" },
    { value: "pending", label: "Pending" },
    { value: "processing", label: "Processing" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
]

export default function HistoryPage() {
    const { data: session } = useSession()
    const [orders, setOrders] = useState<Order[]>([])
    const [filteredOrders, setFilteredOrders] = useState<Order[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [statusFilter, setStatusFilter] = useState("all")
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)
    const [updatingStatus, setUpdatingStatus] = useState<string | null>(null)

    useEffect(() => {
        if (session?.user?.id) {
            loadOrders()
        }
    }, [session?.user?.id])

    useEffect(() => {
        filterOrders()
    }, [orders, searchQuery, statusFilter])

    async function loadOrders() {
        setLoading(true)
        try {
            const response = await fetch("/api/orders")
            if (response.ok) {
                const data = await response.json()
                setOrders(data)
            }
        } catch (error) {
            console.error("Error loading orders:", error)
        } finally {
            setLoading(false)
        }
    }

    function filterOrders() {
        let filtered = [...orders]

        if (statusFilter !== "all") {
            filtered = filtered.filter((order) => order.status === statusFilter)
        }

        if (searchQuery) {
            const query = searchQuery.toLowerCase()
            filtered = filtered.filter(
                (order) =>
                    order.customer_name.toLowerCase().includes(query) ||
                    (order.customer_email?.toLowerCase().includes(query)) ||
                    order.id.toLowerCase().includes(query)
            )
        }

        setFilteredOrders(filtered)
    }

    async function handleStatusChange(orderId: string, newStatus: Order["status"]) {
        setUpdatingStatus(orderId)
        try {
            const response = await fetch(`/api/orders/${orderId}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ status: newStatus }),
            })

            if (response.ok) {
                await loadOrders()
            }
        } catch (error) {
            console.error("Error updating order status:", error)
        } finally {
            setUpdatingStatus(null)
        }
    }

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
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Order History</h1>
                    <p className="text-muted-foreground">
                        View and manage all your orders
                    </p>
                </div>
                <Button onClick={loadOrders} variant="outline" size="sm">
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Refresh
                </Button>
            </div>

            {/* Filters */}
            <Card>
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            placeholder="Search by name, email, or order ID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Filter className="h-4 w-4 text-muted-foreground" />
                        <Select
                            options={statusOptions}
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="w-40"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Orders Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Orders</CardTitle>
                    <CardDescription>
                        {filteredOrders.length} order{filteredOrders.length !== 1 ? "s" : ""} found
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {filteredOrders.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <Package className="mb-4 h-12 w-12 text-muted-foreground/50" />
                            <h3 className="text-lg font-medium">No orders found</h3>
                            <p className="text-sm text-muted-foreground">
                                {searchQuery || statusFilter !== "all"
                                    ? "Try adjusting your filters"
                                    : "Create your first order to get started"}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Order ID</TableHead>
                                        <TableHead>Customer</TableHead>
                                        <TableHead>Items</TableHead>
                                        <TableHead>Total</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredOrders.map((order) => (
                                        <TableRow key={order.id}>
                                            <TableCell className="font-mono text-xs">
                                                {order.id.slice(0, 8)}...
                                            </TableCell>
                                            <TableCell>
                                                <div>
                                                    <div className="font-medium">{order.customer_name}</div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {order.customer_email || "—"}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground">
                                                        {order.customer_phone}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="space-y-1">
                                                    {order.items?.slice(0, 2).map((item, i) => (
                                                        <div key={i} className="text-sm">
                                                            {item.quantity}x {item.name}
                                                        </div>
                                                    ))}
                                                    {order.items && order.items.length > 2 && (
                                                        <div className="text-xs text-muted-foreground">
                                                            +{order.items.length - 2} more
                                                        </div>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                ₹{Number(order.total).toFixed(2)}
                                            </TableCell>
                                            <TableCell>
                                                {order.status === "cancelled" ? (
                                                    <Badge variant={statusBadgeVariant[order.status]}>
                                                        Cancelled
                                                    </Badge>
                                                ) : (
                                                    <Select
                                                        options={[
                                                            { value: "pending", label: "Pending" },
                                                            { value: "processing", label: "Processing" },
                                                            { value: "completed", label: "Completed" },
                                                            { value: "cancelled", label: "Cancelled" },
                                                        ]}
                                                        value={order.status}
                                                        onChange={(e) => {
                                                            const nextStatus = e.target
                                                                .value as Order["status"]

                                                            if (
                                                                nextStatus === "cancelled" &&
                                                                !window.confirm(
                                                                    "Are you sure you want to cancel this order? This action cannot be changed later."
                                                                )
                                                            ) {
                                                                // Revert select UI back to previous value
                                                                e.target.value = order.status
                                                                return
                                                            }

                                                            handleStatusChange(order.id, nextStatus)
                                                        }}
                                                        disabled={updatingStatus === order.id}
                                                        className="w-32"
                                                    />
                                                )}
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                <div>{new Date(order.created_at).toLocaleDateString()}</div>
                                                <div className="text-xs">
                                                    {new Date(order.created_at).toLocaleTimeString()}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setSelectedOrder(order)}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Order Detail Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <CardHeader className="flex flex-row items-start justify-between">
                            <div>
                                <CardTitle className="font-mono text-sm">
                                    Order {selectedOrder.id.slice(0, 8)}...
                                </CardTitle>
                                <CardDescription>
                                    {new Date(selectedOrder.created_at).toLocaleString()}
                                </CardDescription>
                            </div>
                            <Badge variant={statusBadgeVariant[selectedOrder.status]}>
                                {selectedOrder.status.charAt(0).toUpperCase() +
                                    selectedOrder.status.slice(1)}
                            </Badge>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            {/* Customer */}
                            <div>
                                <h4 className="mb-2 text-sm font-medium text-muted-foreground">
                                    Customer
                                </h4>
                                <div className="rounded-lg bg-muted/50 p-3">
                                    <p className="font-medium">{selectedOrder.customer_name}</p>
                                    <p className="text-sm text-muted-foreground">
                                        {selectedOrder.customer_email || "—"}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        {selectedOrder.customer_phone}
                                    </p>
                                </div>
                            </div>

                            {/* Items */}
                            <div>
                                <h4 className="mb-2 text-sm font-medium text-muted-foreground">
                                    Items
                                </h4>
                                <div className="space-y-2">
                                    {selectedOrder.items?.map((item, i) => (
                                        <div
                                            key={i}
                                            className="flex items-center justify-between rounded-lg bg-muted/50 p-3"
                                        >
                                            <div>
                                                <p className="font-medium">{item.name}</p>
                                                <p className="text-sm text-muted-foreground">
                                                    Qty: {item.quantity} × ₹{Number(item.price).toFixed(2)}
                                                </p>
                                            </div>
                                            <p className="font-medium">
                                                ₹{(item.quantity * Number(item.price)).toFixed(2)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Notes */}
                            {selectedOrder.notes && (
                                <div>
                                    <h4 className="mb-2 text-sm font-medium text-muted-foreground">
                                        Notes
                                    </h4>
                                    <p className="rounded-lg bg-muted/50 p-3 text-sm">
                                        {selectedOrder.notes}
                                    </p>
                                </div>
                            )}

                            {/* Total */}
                            <div className="flex items-center justify-between rounded-lg bg-gradient-to-r from-violet-500/10 to-fuchsia-500/10 p-4">
                                <span className="text-lg font-medium">Total</span>
                                <span className="text-2xl font-bold text-violet-600">
                                    ₹{Number(selectedOrder.total).toFixed(2)}
                                </span>
                            </div>

                            <Button
                                variant="outline"
                                className="w-full"
                                onClick={() => setSelectedOrder(null)}
                            >
                                Close
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            )}
        </div>
    )
}
