"use client"

import { useEffect, useState, useRef } from "react"
import { useSession } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Select } from "@/components/ui/select"
import { Dish } from "@/types"
import {
    Plus,
    Pencil,
    Trash2,
    UtensilsCrossed,
    IndianRupee,
    Image as ImageIcon,
    X,
    Check,
    Search,
    Upload,
    Loader2
} from "lucide-react"

const categoryOptions = [
    { value: "starter", label: "Starter" },
    { value: "main", label: "Main Course" },
    { value: "biryani", label: "Biryani" },
    { value: "bread", label: "Bread" },
    { value: "rice", label: "Rice" },
    { value: "dessert", label: "Dessert" },
    { value: "beverage", label: "Beverage" },
    { value: "sides", label: "Sides" },
]

export default function AdminPage() {
    const { data: session } = useSession()
    const [dishes, setDishes] = useState<Dish[]>([])
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editingDish, setEditingDish] = useState<Dish | null>(null)
    const [searchQuery, setSearchQuery] = useState("")
    const [saving, setSaving] = useState(false)
    const [uploading, setUploading] = useState(false)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [formData, setFormData] = useState({
        name: "",
        description: "",
        price: "",
        image_url: "",
        category: "main",
        is_available: true,
    })

    useEffect(() => {
        if (session?.user?.id) {
            syncUser().then(() => loadDishes())
        }
    }, [session?.user?.id])

    async function syncUser() {
        try {
            await fetch("/api/user/sync", { method: "POST" })
        } catch (error) {
            console.error("Error syncing user:", error)
        }
    }

    async function loadDishes() {
        setLoading(true)
        try {
            const response = await fetch("/api/dishes")
            if (response.ok) {
                const data = await response.json()
                setDishes(data)
            }
        } catch (error) {
            console.error("Error loading dishes:", error)
        } finally {
            setLoading(false)
        }
    }

    function resetForm() {
        setFormData({
            name: "",
            description: "",
            price: "",
            image_url: "",
            category: "main",
            is_available: true,
        })
        setEditingDish(null)
        setShowForm(false)
    }

    function handleEdit(dish: Dish) {
        setFormData({
            name: dish.name,
            description: dish.description || "",
            price: dish.price.toString(),
            image_url: dish.image_url || "",
            category: dish.category,
            is_available: dish.is_available,
        })
        setEditingDish(dish)
        setShowForm(true)
    }

    async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (!file) return

        // Validate file type
        const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"]
        if (!allowedTypes.includes(file.type)) {
            alert("Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed.")
            return
        }

        // Validate file size (5MB max)
        if (file.size > 5 * 1024 * 1024) {
            alert("File too large. Maximum size is 5MB.")
            return
        }

        setUploading(true)

        try {
            const formDataUpload = new FormData()
            formDataUpload.append("file", file)

            const response = await fetch("/api/upload", {
                method: "POST",
                body: formDataUpload,
            })

            if (response.ok) {
                const data = await response.json()
                setFormData((prev) => ({ ...prev, image_url: data.url }))
            } else {
                const error = await response.json()
                alert(error.error || "Failed to upload image")
            }
        } catch (error) {
            console.error("Upload error:", error)
            alert("Failed to upload image")
        } finally {
            setUploading(false)
            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = ""
            }
        }
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setSaving(true)

        try {
            const payload = {
                name: formData.name,
                description: formData.description || null,
                price: parseFloat(formData.price),
                image_url: formData.image_url || null,
                category: formData.category,
                is_available: formData.is_available,
            }

            const url = editingDish ? `/api/dishes/${editingDish.id}` : "/api/dishes"
            const method = editingDish ? "PATCH" : "POST"

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })

            if (response.ok) {
                await loadDishes()
                resetForm()
            }
        } catch (error) {
            console.error("Error saving dish:", error)
        } finally {
            setSaving(false)
        }
    }

    async function handleDelete(id: string) {
        if (!confirm("Are you sure you want to delete this dish?")) return

        try {
            const response = await fetch(`/api/dishes/${id}`, { method: "DELETE" })
            if (response.ok) {
                await loadDishes()
            }
        } catch (error) {
            console.error("Error deleting dish:", error)
        }
    }

    async function toggleAvailability(dish: Dish) {
        try {
            const response = await fetch(`/api/dishes/${dish.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ is_available: !dish.is_available }),
            })
            if (response.ok) {
                await loadDishes()
            }
        } catch (error) {
            console.error("Error toggling availability:", error)
        }
    }

    const filteredDishes = dishes.filter(
        (dish) =>
            dish.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            dish.category.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const groupedDishes = filteredDishes.reduce((acc, dish) => {
        const category = dish.category || "other"
        if (!acc[category]) acc[category] = []
        acc[category].push(dish)
        return acc
    }, {} as Record<string, Dish[]>)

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
                    <h1 className="text-3xl font-bold tracking-tight">Menu Management</h1>
                    <p className="text-muted-foreground">Add and manage your dishes</p>
                </div>
                <Button
                    onClick={() => setShowForm(true)}
                    className="bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-600 hover:to-fuchsia-600"
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Dish
                </Button>
            </div>

            {/* Search */}
            <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    placeholder="Search dishes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                />
            </div>

            {/* Add/Edit Form Modal */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle>{editingDish ? "Edit Dish" : "Add New Dish"}</CardTitle>
                                <CardDescription>
                                    {editingDish ? "Update dish details" : "Add a new item to your menu"}
                                </CardDescription>
                            </div>
                            <Button variant="ghost" size="icon" onClick={resetForm}>
                                <X className="h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="name">Dish Name *</Label>
                                    <Input
                                        id="name"
                                        placeholder="e.g., Chicken Biryani"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="description">Description</Label>
                                    <Textarea
                                        id="description"
                                        placeholder="Describe the dish..."
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        rows={3}
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="price">Price (₹) *</Label>
                                        <div className="relative">
                                            <IndianRupee className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                            <Input
                                                id="price"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                placeholder="0.00"
                                                value={formData.price}
                                                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                                                className="pl-10"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="category">Category</Label>
                                        <Select
                                            options={categoryOptions}
                                            value={formData.category}
                                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                        />
                                    </div>
                                </div>

                                {/* Image Upload Section */}
                                <div className="space-y-3">
                                    <Label>Dish Image</Label>

                                    {/* Upload Button */}
                                    <div className="flex gap-2">
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,image/gif"
                                            onChange={handleImageUpload}
                                            className="hidden"
                                            id="image-upload"
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={uploading}
                                            className="flex-1"
                                        >
                                            {uploading ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Uploading...
                                                </>
                                            ) : (
                                                <>
                                                    <Upload className="mr-2 h-4 w-4" />
                                                    Upload Image
                                                </>
                                            )}
                                        </Button>
                                    </div>

                                    <div className="relative flex items-center">
                                        <div className="flex-grow border-t border-border"></div>
                                        <span className="mx-4 text-xs text-muted-foreground">or paste URL</span>
                                        <div className="flex-grow border-t border-border"></div>
                                    </div>

                                    {/* URL Input */}
                                    <div className="relative">
                                        <ImageIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input
                                            type="url"
                                            placeholder="https://example.com/image.jpg"
                                            value={formData.image_url}
                                            onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                                            className="pl-10"
                                        />
                                    </div>

                                    {/* Image Preview */}
                                    {formData.image_url && (
                                        <div className="relative rounded-lg border overflow-hidden">
                                            <img
                                                src={formData.image_url}
                                                alt="Preview"
                                                className="h-40 w-full object-cover"
                                                onError={(e) => {
                                                    (e.target as HTMLImageElement).src =
                                                        "https://via.placeholder.com/300x200?text=Invalid+Image"
                                                }}
                                            />
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="icon"
                                                className="absolute top-2 right-2 h-8 w-8"
                                                onClick={() => setFormData({ ...formData, image_url: "" })}
                                            >
                                                <X className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    )}

                                    <p className="text-xs text-muted-foreground">
                                        Supported formats: JPEG, PNG, WebP, GIF. Max size: 5MB
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        id="is_available"
                                        checked={formData.is_available}
                                        onChange={(e) => setFormData({ ...formData, is_available: e.target.checked })}
                                        className="h-4 w-4 rounded border-gray-300"
                                    />
                                    <Label htmlFor="is_available" className="cursor-pointer">
                                        Available for ordering
                                    </Label>
                                </div>

                                <div className="flex gap-2 pt-4">
                                    <Button type="button" variant="outline" onClick={resetForm} className="flex-1">
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={saving || uploading}
                                        className="flex-1 bg-gradient-to-r from-violet-500 to-fuchsia-500"
                                    >
                                        {saving ? (
                                            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                        ) : editingDish ? (
                                            "Update Dish"
                                        ) : (
                                            "Add Dish"
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Dishes List */}
            {dishes.length === 0 ? (
                <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                        <UtensilsCrossed className="mb-4 h-12 w-12 text-muted-foreground/50" />
                        <h3 className="text-lg font-medium">No dishes yet</h3>
                        <p className="text-sm text-muted-foreground">Add your first dish to get started</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="space-y-8">
                    {Object.entries(groupedDishes).map(([category, categoryDishes]) => (
                        <div key={category}>
                            <h2 className="mb-4 text-lg font-semibold capitalize">{category}</h2>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {categoryDishes.map((dish) => (
                                    <Card key={dish.id} className={!dish.is_available ? "opacity-60" : ""}>
                                        {dish.image_url && (
                                            <div className="relative h-40 overflow-hidden rounded-t-xl">
                                                <img
                                                    src={dish.image_url}
                                                    alt={dish.name}
                                                    className="h-full w-full object-cover"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).style.display = "none"
                                                    }}
                                                />
                                                {!dish.is_available && (
                                                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                                                        <Badge variant="secondary">Unavailable</Badge>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                        <CardContent className="p-4">
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex-1">
                                                    <h3 className="font-semibold">{dish.name}</h3>
                                                    {dish.description && (
                                                        <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                                                            {dish.description}
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="text-right">
                                                    <div className="flex items-center font-bold text-violet-600">
                                                        <IndianRupee className="h-4 w-4" />
                                                        {Number(dish.price).toFixed(2)}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="mt-4 flex items-center justify-between">
                                                {/* Availability toggle (card view) */}
                                                <button
                                                    type="button"
                                                    onClick={() => toggleAvailability(dish)}
                                                    className={`inline-flex items-center gap-2 rounded-full border px-2 py-1 text-xs font-medium transition-colors ${dish.is_available
                                                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600"
                                                        : "border-muted bg-muted text-muted-foreground"
                                                        }`}
                                                    aria-pressed={dish.is_available}
                                                >
                                                    <div
                                                        className={`h-4 w-7 rounded-full border transition-colors ${dish.is_available
                                                            ? "border-emerald-500 bg-emerald-500/80"
                                                            : "border-muted bg-muted"
                                                            }`}
                                                    >
                                                        <div
                                                            className={`h-3 w-3 rounded-full bg-white shadow transition-transform ${dish.is_available ? "translate-x-3" : "translate-x-0.5"
                                                                }`}
                                                        />
                                                    </div>
                                                    <span>{dish.is_available ? "Available" : "Unavailable"}</span>
                                                </button>
                                                <div className="flex gap-1">
                                                    <Button variant="ghost" size="icon" onClick={() => handleEdit(dish)}>
                                                        <Pencil className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => handleDelete(dish.id)}
                                                        className="text-destructive hover:text-destructive"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
