"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dish, OrderItem } from "@/types"
import {
    Plus,
    Trash2,
    ShoppingCart,
    Package,
    User,
    Phone,
    Mail,
    FileText,
    Search,
    IndianRupee,
    X
} from "lucide-react"

interface SelectedItem {
    dish: Dish
    quantity: number
}

export default function OrderPage() {
    const router = useRouter()
    const { data: session } = useSession()
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [dishes, setDishes] = useState<Dish[]>([])
    const [searchQuery, setSearchQuery] = useState("")
    const [searchResults, setSearchResults] = useState<Dish[]>([])
    const [showDropdown, setShowDropdown] = useState(false)
    const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([])
    const searchRef = useRef<HTMLDivElement>(null)

    const [formData, setFormData] = useState({
        customer_name: "",
        customer_email: "",
        customer_phone: "",
        notes: "",
    })

    useEffect(() => {
        // Sync user to database first, then load dishes
        syncUser().then(() => loadDishes())
    }, [])

    async function syncUser() {
        try {
            await fetch("/api/user/sync", { method: "POST" })
        } catch (error) {
            console.error("Error syncing user:", error)
        }
    }

    useEffect(() => {
        // Close dropdown when clicking outside
        function handleClickOutside(event: MouseEvent) {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setShowDropdown(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [])

    useEffect(() => {
        // Filter dishes based on search
        if (searchQuery.trim()) {
            const filtered = dishes.filter(
                (dish) =>
                    dish.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    dish.category.toLowerCase().includes(searchQuery.toLowerCase())
            )
            setSearchResults(filtered)
        } else {
            setSearchResults(dishes)
        }
    }, [searchQuery, dishes])

    async function loadDishes() {
        try {
            const response = await fetch("/api/dishes?available=true")
            if (response.ok) {
                const data = await response.json()
                setDishes(data)
                setSearchResults(data)
            }
        } catch (error) {
            console.error("Error loading dishes:", error)
        }
    }

    const handleInputChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        setFormData((prev) => ({
            ...prev,
            [e.target.name]: e.target.value,
        }))
    }

    const addDishToOrder = (dish: Dish) => {
        const existing = selectedItems.find((item) => item.dish.id === dish.id)
        if (existing) {
            setSelectedItems(
                selectedItems.map((item) =>
                    item.dish.id === dish.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                )
            )
        } else {
            setSelectedItems([...selectedItems, { dish, quantity: 1 }])
        }
        setSearchQuery("")
        setShowDropdown(false)
    }

    const updateQuantity = (dishId: string, quantity: number) => {
        if (quantity <= 0) {
            removeItem(dishId)
            return
        }
        setSelectedItems(
            selectedItems.map((item) =>
                item.dish.id === dishId ? { ...item, quantity } : item
            )
        )
    }

    const removeItem = (dishId: string) => {
        setSelectedItems(selectedItems.filter((item) => item.dish.id !== dishId))
    }

    const calculateTotal = () => {
        return selectedItems.reduce(
            (sum, item) => sum + Number(item.dish.price) * item.quantity,
            0
        )
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!session?.user?.id) {
            setError("You must be logged in to create an order")
            return
        }

        if (selectedItems.length === 0) {
            setError("Please add at least one item to the order")
            return
        }

        setLoading(true)
        setError("")

        try {
            const orderItems: OrderItem[] = selectedItems.map((item, index) => ({
                id: (index + 1).toString(),
                name: item.dish.name,
                quantity: item.quantity,
                price: Number(item.dish.price),
                dish_id: item.dish.id,
            }))

            const response = await fetch("/api/orders", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    customer_name: formData.customer_name,
                    customer_email: formData.customer_email || null,
                    customer_phone: formData.customer_phone,
                    items: orderItems,
                    total: calculateTotal(),
                    status: "pending",
                    notes: formData.notes || null,
                }),
            })

            if (!response.ok) {
                const data = await response.json()
                throw new Error(data.error || "Failed to create order")
            }

            router.push("/history")
        } catch (err) {
            console.error("Failed to create order:", err)
            setError(err instanceof Error ? err.message : "Failed to create order")
        } finally {
            setLoading(false)
        }
    }

    // Group dishes by category for the dropdown
    const groupedResults = searchResults.reduce((acc, dish) => {
        const category = dish.category || "other"
        if (!acc[category]) acc[category] = []
        acc[category].push(dish)
        return acc
    }, {} as Record<string, Dish[]>)

    return (
        <div className="mx-auto max-w-4xl space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight">New Order</h1>
                <p className="text-muted-foreground">
                    Create a new order for your customer
                </p>
            </div>

            {error && (
                <div className="rounded-lg bg-destructive/10 p-3 text-center text-sm text-destructive">
                    {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Customer Information */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <User className="h-5 w-5 text-violet-500" />
                            Customer Information
                        </CardTitle>
                        <CardDescription>
                            Enter the customer&apos;s contact details
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2 sm:col-span-2">
                            <Label htmlFor="customer_name">Full Name</Label>
                            <div className="relative">
                                <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    id="customer_name"
                                    name="customer_name"
                                    placeholder="John Doe"
                                    value={formData.customer_name}
                                    onChange={handleInputChange}
                                    className="pl-10"
                                    required
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="customer_email">Email <span className="text-muted-foreground text-xs">(optional)</span></Label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    id="customer_email"
                                    name="customer_email"
                                    type="email"
                                    placeholder="john@example.com"
                                    value={formData.customer_email}
                                    onChange={handleInputChange}
                                    className="pl-10"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="customer_phone">Phone</Label>
                            <div className="relative">
                                <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    id="customer_phone"
                                    name="customer_phone"
                                    type="tel"
                                    placeholder="+91 98765 43210"
                                    value={formData.customer_phone}
                                    onChange={handleInputChange}
                                    className="pl-10"
                                    required
                                />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Order Items */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Package className="h-5 w-5 text-violet-500" />
                            Order Items
                        </CardTitle>
                        <CardDescription>
                            Search and select dishes from your menu
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Search Dropdown */}
                        <div ref={searchRef} className="relative">
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    placeholder="Search dishes to add..."
                                    value={searchQuery}
                                    onChange={(e) => {
                                        setSearchQuery(e.target.value)
                                        setShowDropdown(true)
                                    }}
                                    onFocus={() => setShowDropdown(true)}
                                    className="pl-10"
                                />
                            </div>

                            {/* Dropdown */}
                            {showDropdown && (
                                <div className="absolute z-50 mt-1 max-h-80 w-full overflow-auto rounded-lg border bg-card shadow-lg">
                                    {searchResults.length === 0 ? (
                                        <div className="p-4 text-center text-sm text-muted-foreground">
                                            No dishes found. Add dishes in the Admin panel.
                                        </div>
                                    ) : (
                                        Object.entries(groupedResults).map(([category, categoryDishes]) => (
                                            <div key={category}>
                                                <div className="sticky top-0 bg-muted px-3 py-2 text-xs font-semibold uppercase text-muted-foreground">
                                                    {category}
                                                </div>
                                                {categoryDishes.map((dish) => (
                                                    <button
                                                        key={dish.id}
                                                        type="button"
                                                        onClick={() => addDishToOrder(dish)}
                                                        className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-accent"
                                                    >
                                                        {dish.image_url && (
                                                            <img
                                                                src={dish.image_url}
                                                                alt={dish.name}
                                                                className="h-10 w-10 rounded object-cover"
                                                            />
                                                        )}
                                                        <div className="flex-1">
                                                            <div className="font-medium">{dish.name}</div>
                                                            {dish.description && (
                                                                <div className="text-xs text-muted-foreground line-clamp-1">
                                                                    {dish.description}
                                                                </div>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center font-semibold text-violet-600">
                                                            <IndianRupee className="h-3 w-3" />
                                                            {Number(dish.price).toFixed(2)}
                                                        </div>
                                                        <Plus className="h-4 w-4 text-muted-foreground" />
                                                    </button>
                                                ))}
                                            </div>
                                        ))
                                    )}
                                </div>
                            )}
                        </div>

                        {/* Selected Items */}
                        {selectedItems.length > 0 && (
                            <div className="space-y-2">
                                {selectedItems.map((item) => (
                                    <div
                                        key={item.dish.id}
                                        className="flex items-center gap-4 rounded-lg border bg-muted/30 p-3"
                                    >
                                        {item.dish.image_url && (
                                            <img
                                                src={item.dish.image_url}
                                                alt={item.dish.name}
                                                className="h-12 w-12 rounded object-cover"
                                            />
                                        )}
                                        <div className="flex-1">
                                            <div className="font-medium">{item.dish.name}</div>
                                            <div className="flex items-center text-sm text-muted-foreground">
                                                <IndianRupee className="h-3 w-3" />
                                                {Number(item.dish.price).toFixed(2)} each
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                className="h-8 w-8"
                                                onClick={() => updateQuantity(item.dish.id, item.quantity - 1)}
                                            >
                                                -
                                            </Button>
                                            <span className="w-8 text-center font-medium">{item.quantity}</span>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="icon"
                                                className="h-8 w-8"
                                                onClick={() => updateQuantity(item.dish.id, item.quantity + 1)}
                                            >
                                                +
                                            </Button>
                                        </div>
                                        <div className="w-24 text-right">
                                            <div className="flex items-center justify-end font-semibold text-violet-600">
                                                <IndianRupee className="h-4 w-4" />
                                                {(Number(item.dish.price) * item.quantity).toFixed(2)}
                                            </div>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => removeItem(item.dish.id)}
                                            className="text-muted-foreground hover:text-destructive"
                                        >
                                            <X className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {selectedItems.length === 0 && (
                            <div className="rounded-lg border border-dashed p-8 text-center">
                                <Package className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
                                <p className="text-sm text-muted-foreground">
                                    Search and add dishes to the order
                                </p>
                            </div>
                        )}

                        {/* Total */}
                        {selectedItems.length > 0 && (
                            <div className="flex items-center justify-between rounded-lg bg-gradient-to-r from-violet-500/10 to-fuchsia-500/10 p-4">
                                <span className="text-lg font-medium">Order Total</span>
                                <span className="flex items-center text-2xl font-bold text-violet-600">
                                    <IndianRupee className="h-6 w-6" />
                                    {calculateTotal().toFixed(2)}
                                </span>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Notes */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5 text-violet-500" />
                            Additional Notes
                        </CardTitle>
                        <CardDescription>
                            Any special instructions or notes for this order
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Textarea
                            name="notes"
                            placeholder="Enter any special instructions, delivery notes, or other information..."
                            value={formData.notes}
                            onChange={handleInputChange}
                            rows={4}
                        />
                    </CardContent>
                </Card>

                {/* Submit */}
                <div className="flex flex-col gap-4 sm:flex-row sm:justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => router.back()}
                        className="sm:w-auto"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={loading || selectedItems.length === 0}
                        className="bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-600 hover:to-fuchsia-600 sm:w-auto"
                    >
                        {loading ? (
                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        ) : (
                            <>
                                <ShoppingCart className="mr-2 h-4 w-4" />
                                Create Order
                            </>
                        )}
                    </Button>
                </div>
            </form>
        </div>
    )
}
