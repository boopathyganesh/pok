"use client"

import { useEffect, useMemo, useState } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Investment, Order } from "@/types"
import {
    Plus,
    Pencil,
    Trash2,
    IndianRupee,
    X,
    Search,
    Loader2,
    Wallet,
    CalendarRange,
    Users,
    TrendingUp,
    TrendingDown,
    Scale
} from "lucide-react"

const paymentModeOptions = [
    { value: "cash", label: "Cash" },
    { value: "upi", label: "UPI" },
    { value: "card", label: "Card" },
    { value: "other", label: "Other" },
]

const paidByOptions = [
    { value: "chitra", label: "Chitra" },
    { value: "santhiya", label: "Santhiya" },
    { value: "other", label: "Other" },
]

export default function InvestmentsPage() {
    const { data: session } = useSession()
    const [investments, setInvestments] = useState<Investment[]>([])
    const [orders, setOrders] = useState<Order[]>([])
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editingInvestment, setEditingInvestment] = useState<Investment | null>(null)
    const [searchQuery, setSearchQuery] = useState("")
    const [saving, setSaving] = useState(false)
    const [formData, setFormData] = useState({
        name: "",
        amount: "",
        purchase_date: new Date().toISOString().slice(0, 10),
        payment_mode: "cash" as Investment["payment_mode"],
        paid_by: "chitra" as Investment["paid_by"],
        notes: "",
    })

    useEffect(() => {
        if (session?.user?.id) {
            loadData()
        }
    }, [session?.user?.id])

    const filtered = useMemo(() => {
        const query = searchQuery.trim().toLowerCase()
        let data = [...investments]

        if (query) {
            data = data.filter(
                (inv) =>
                    inv.name.toLowerCase().includes(query) ||
                    inv.notes?.toLowerCase().includes(query) ||
                    inv.payment_mode.toLowerCase().includes(query) ||
                    inv.paid_by.toLowerCase().includes(query)
            )
        }

        return data.sort(
            (a, b) => new Date(b.purchase_date).getTime() - new Date(a.purchase_date).getTime()
        )
    }, [investments, searchQuery])

    async function loadData() {
        setLoading(true)
        try {
            const [invRes, orderRes] = await Promise.all([
                fetch("/api/investments"),
                fetch("/api/orders"),
            ])

            if (invRes.ok) {
                const data = await invRes.json()
                setInvestments(data)
            }

            if (orderRes.ok) {
                const data = await orderRes.json()
                setOrders(data)
            }
        } catch (error) {
            console.error("Error loading investments:", error)
        } finally {
            setLoading(false)
        }
    }

    function resetForm() {
        setFormData({
            name: "",
            amount: "",
            purchase_date: new Date().toISOString().slice(0, 10),
            payment_mode: "cash",
            paid_by: "chitra",
            notes: "",
        })
        setEditingInvestment(null)
        setShowForm(false)
    }

    function handleEdit(investment: Investment) {
        setFormData({
            name: investment.name,
            amount: investment.amount.toString(),
            purchase_date: investment.purchase_date,
            payment_mode: investment.payment_mode,
            paid_by: investment.paid_by,
            notes: investment.notes || "",
        })
        setEditingInvestment(investment)
        setShowForm(true)
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setSaving(true)

        try {
            const payload = {
                name: formData.name,
                amount: parseFloat(formData.amount),
                purchase_date: formData.purchase_date,
                payment_mode: formData.payment_mode,
                paid_by: formData.paid_by,
                notes: formData.notes || null,
            }

            const url = editingInvestment
                ? `/api/investments/${editingInvestment.id}`
                : "/api/investments"
            const method = editingInvestment ? "PUT" : "POST"

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            if (response.ok) {
                resetForm()
                loadData()
            } else {
                const error = await response.json()
                alert(error.error || "Failed to save investment")
            }
        } catch (error) {
            console.error("Error saving investment:", error)
            alert("Failed to save investment")
        } finally {
            setSaving(false)
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Are you sure you want to delete this investment?")) return

        try {
            const response = await fetch(`/api/investments/${id}`, {
                method: "DELETE",
            })

            if (response.ok) {
                loadData()
            } else {
                alert("Failed to delete investment")
            }
        } catch (error) {
            console.error("Error deleting investment:", error)
            alert("Failed to delete investment")
        }
    }

    // Derived stats
    const totalSpend = investments.reduce((sum, inv) => sum + Number(inv.amount), 0)
    const totalRevenue = orders
        .filter((o) => o.status !== "cancelled")
        .reduce((sum, o) => sum + Number(o.total), 0)
    const totalProfitLoss = totalRevenue - totalSpend
    const today = new Date().toISOString().slice(0, 10)
    const todaysSpend = investments
        .filter((inv) => inv.purchase_date === today)
        .reduce((sum, inv) => sum + Number(inv.amount), 0)
    const todaysRevenue = orders
        .filter((o) => o.status !== "cancelled" && o.created_at.slice(0, 10) === today)
        .reduce((sum, o) => sum + Number(o.total), 0)
    const todaysProfitLoss = todaysRevenue - todaysSpend

    const dailyCombined = useMemo(() => {
        const spendMap = new Map<string, number>()
        investments.forEach((inv) => {
            const current = spendMap.get(inv.purchase_date) || 0
            spendMap.set(inv.purchase_date, current + Number(inv.amount))
        })

        const revenueMap = new Map<string, number>()
        orders
            .filter((o) => o.status !== "cancelled")
            .forEach((o) => {
                const date = o.created_at.slice(0, 10)
                const current = revenueMap.get(date) || 0
                revenueMap.set(date, current + Number(o.total))
            })

        const dates = new Set<string>([...spendMap.keys(), ...revenueMap.keys()])
        return Array.from(dates)
            .map((date) => {
                const spend = spendMap.get(date) || 0
                const revenue = revenueMap.get(date) || 0
                return { date, spend, revenue, profit: revenue - spend }
            })
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    }, [investments, orders])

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
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Ops Investment Sheet</h1>
                    <p className="text-muted-foreground">Track daily purchases (groceries/supplies) with payer & payment mode</p>
                </div>
                <Button
                    onClick={() => {
                        resetForm()
                        setShowForm(true)
                    }}
                    className="gap-2"
                >
                    <Plus className="h-4 w-4" />
                    Add Investment
                </Button>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="relative overflow-hidden">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-4">
                        <div className="h-full w-full rounded-full bg-linear-to-br from-blue-500/20 to-indigo-500/20" />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Total Revenue
                        </CardTitle>
                        <TrendingUp className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold flex items-center">
                            <IndianRupee className="h-6 w-6" />
                            {totalRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Orders revenue (excludes cancelled)
                        </div>
                    </CardContent>
                </Card>

                <Card className="relative overflow-hidden">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-4">
                        <div className="h-full w-full rounded-full bg-linear-to-br from-amber-500/20 to-orange-500/20" />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Total Spend
                        </CardTitle>
                        <Wallet className="h-4 w-4 text-amber-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold flex items-center">
                            <IndianRupee className="h-6 w-6" />
                            {totalSpend.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Cumulative ops spend recorded
                        </div>
                    </CardContent>
                </Card>

                <Card className="relative overflow-hidden">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-4">
                        <div className="h-full w-full rounded-full bg-linear-to-br from-emerald-500/20 to-teal-500/20" />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Profit / Loss
                        </CardTitle>
                        <Scale className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        <div
                            className={`text-3xl font-bold flex items-center ${totalProfitLoss >= 0 ? "text-emerald-600" : "text-red-500"}`}
                        >
                            <IndianRupee className="h-6 w-6" />
                            {Math.abs(totalProfitLoss).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            {totalProfitLoss >= 0 ? "Net profit" : "Net loss"} (revenue - spend)
                        </div>
                    </CardContent>
                </Card>

                <Card className="relative overflow-hidden">
                    <div className="absolute right-0 top-0 h-24 w-24 translate-x-8 -translate-y-4">
                        <div className="h-full w-full rounded-full bg-linear-to-br from-violet-500/20 to-fuchsia-500/20" />
                    </div>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Today P&L
                        </CardTitle>
                        {todaysProfitLoss >= 0 ? (
                            <TrendingUp className="h-4 w-4 text-emerald-500" />
                        ) : (
                            <TrendingDown className="h-4 w-4 text-red-500" />
                        )}
                    </CardHeader>
                    <CardContent>
                        <div
                            className={`text-3xl font-bold flex items-center ${todaysProfitLoss >= 0 ? "text-emerald-600" : "text-red-500"}`}
                        >
                            <IndianRupee className="h-6 w-6" />
                            {Math.abs(todaysProfitLoss).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <div className="mt-1 text-xs text-muted-foreground">
                            Revenue {todaysRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ·
                            Spend {todaysSpend.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Form Modal */}
            {showForm && (
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>{editingInvestment ? "Edit Entry" : "Add Entry"}</CardTitle>
                        <Button variant="ghost" size="icon" onClick={resetForm}>
                            <X className="h-4 w-4" />
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Item / Purpose *</Label>
                                    <Input
                                        id="name"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="e.g., Rice, Dal, Veggies, Gas"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="amount">Amount (₹) *</Label>
                                    <Input
                                        id="amount"
                                        type="number"
                                        step="0.01"
                                        value={formData.amount}
                                        onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                        placeholder="0.00"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="purchase_date">Date *</Label>
                                    <Input
                                        id="purchase_date"
                                        type="date"
                                        value={formData.purchase_date}
                                        onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="payment_mode">Mode of Payment *</Label>
                                    <Select
                                        id="payment_mode"
                                        options={paymentModeOptions}
                                        value={formData.payment_mode}
                                        onChange={(e) => setFormData({ ...formData, payment_mode: e.target.value as Investment["payment_mode"] })}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="paid_by">Person who paid *</Label>
                                    <Select
                                        id="paid_by"
                                        options={paidByOptions}
                                        value={formData.paid_by}
                                        onChange={(e) => setFormData({ ...formData, paid_by: e.target.value as Investment["paid_by"] })}
                                        required
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="notes">Notes</Label>
                                <Textarea
                                    id="notes"
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    placeholder="Vendor, invoice, usage notes, shelf life, storage location"
                                    rows={3}
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={resetForm}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={saving}>
                                    {saving ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        editingInvestment ? "Update" : "Add"
                                    )}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            )}

            {/* Daily revenue vs spend */}
            <Card>
                <CardHeader>
                    <CardTitle>Daily Revenue vs Spend</CardTitle>
                    <CardDescription>Auto-summed per date; P&L = revenue - spend</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                    {dailyCombined.length === 0 ? (
                        <p className="text-sm text-muted-foreground">No entries yet</p>
                    ) : (
                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                            {dailyCombined.map(({ date, spend, revenue, profit }) => (
                                <div
                                    key={date}
                                    className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2 text-sm"
                                >
                                    <span className="font-medium">{new Date(date).toLocaleDateString()}</span>
                                    <div className="flex flex-col items-end gap-1 text-right">
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                            Rev: <IndianRupee className="h-4 w-4" />
                                            {revenue.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                            Spend: <IndianRupee className="h-4 w-4" />
                                            {spend.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                        <span
                                            className={`flex items-center gap-1 text-sm font-semibold ${profit >= 0 ? "text-emerald-600" : "text-red-500"}`}
                                        >
                                            P&L: <IndianRupee className="h-4 w-4" />
                                            {Math.abs(profit).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Filters */}
            <Card>
                <CardHeader>
                    <CardTitle>Investment Sheet</CardTitle>
                    <CardDescription>Each row = one expense / purchase</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="mb-4 flex flex-col gap-4 sm:flex-row">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                placeholder="Search item, payer, mode, notes..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-9"
                            />
                        </div>
                    </div>

                    {filtered.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <CalendarRange className="mb-4 h-12 w-12 text-muted-foreground/50" />
                            <h3 className="text-lg font-medium">No entries found</h3>
                            <p className="text-sm text-muted-foreground">
                                {investments.length === 0
                                    ? "Add your first entry to get started"
                                    : "Try adjusting your search"}
                            </p>
                            {investments.length === 0 && (
                                <Button
                                    onClick={() => {
                                        resetForm()
                                        setShowForm(true)
                                    }}
                                    className="mt-4 gap-2"
                                >
                                    <Plus className="h-4 w-4" />
                                    Add Investment
                                </Button>
                            )}
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>S. No</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Item / Purpose</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Mode of Payment</TableHead>
                                    <TableHead>Person who Paid</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filtered.map((investment, idx) => (
                                    <TableRow key={investment.id}>
                                        <TableCell className="w-[60px]">{idx + 1}</TableCell>
                                        <TableCell>{new Date(investment.purchase_date).toLocaleDateString()}</TableCell>
                                        <TableCell>
                                            <div>
                                                <div className="font-medium">{investment.name}</div>
                                                {investment.notes && (
                                                    <div className="text-xs text-muted-foreground">
                                                        {investment.notes}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center">
                                                <IndianRupee className="h-4 w-4" />
                                                {Number(investment.amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                            </div>
                                        </TableCell>
                                        <TableCell className="capitalize">
                                            {paymentModeOptions.find((m) => m.value === investment.payment_mode)?.label || investment.payment_mode}
                                        </TableCell>
                                        <TableCell className="capitalize">
                                            {paidByOptions.find((p) => p.value === investment.paid_by)?.label || investment.paid_by}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleEdit(investment)}
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(investment.id)}
                                                >
                                                    <Trash2 className="h-4 w-4 text-red-500" />
                                                </Button>
                                            </div>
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

