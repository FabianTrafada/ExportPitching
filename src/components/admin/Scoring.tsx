"use client";

import { useState } from "react";
import { Plus, X, Edit2, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ScoringCategory } from "@/lib/validations/settings";
import { ScoringCategoriesFormProps } from "@/types/type";

const DEFAULT_CATEGORIES: ScoringCategory[] = [
  {
    id: "product-knowledge",
    name: "Product Knowledge",
    description: "Understanding of the product features, benefits, and cultural significance.",
    isDefault: true,
  },
  {
    id: "market-relevance",
    name: "Market Relevance",
    description: "Ability to connect the product to the target market's needs and preferences.",
    isDefault: true,
  },
  {
    id: "handling-objections",
    name: "Handling Objections",
    description: "Skill in addressing buyer concerns (such as quality, certification, cultural fit).",
    isDefault: true,
  },
  {
    id: "negotiation-skills",
    name: "Negotiation Skills",
    description: "Ability to negotiate terms like pricing, shipping, and payment while maintaining margins.",
    isDefault: true,
  },
  {
    id: "logistics-payment",
    name: "Logistics and Payment Understanding",
    description: "Knowledge of export regulations, shipping options, and international payment methods.",
    isDefault: true,
  },
];

export default function ScoringCategoriesForm({ value, onChange }: ScoringCategoriesFormProps) {
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDescriptions, setEditingDescriptions] = useState<Record<string, string>>({});

  // Form states for validation
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleDefaultCategoryToggle = (categoryId: string, checked: boolean) => {
    const defaultCategory = DEFAULT_CATEGORIES.find(cat => cat.id === categoryId);
    if (!defaultCategory) return;

    if (checked) {
      const exists = value.some(cat => cat.id === categoryId);
      if (!exists) {
        const newCategories = [...value, defaultCategory];
        onChange(newCategories);
      }
    } else {
      const newCategories = value.filter(cat => cat.id !== categoryId);
      onChange(newCategories);
      setEditingDescriptions(prev => {
        const updated = { ...prev };
        delete updated[categoryId];
        return updated;
      });
    }
  };

  const handleCustomCategoryAdd = () => {
    const nameInput = document.getElementById('custom-name') as HTMLInputElement;
    const descriptionInput = document.getElementById('custom-description') as HTMLTextAreaElement;
    
    const name = nameInput?.value?.trim() || '';
    const description = descriptionInput?.value?.trim() || '';

    // Clear previous errors
    setFormErrors({});

    // Validate
    const errors: Record<string, string> = {};
    
    if (!name) {
      errors.name = 'Category name is required';
    } else if (name.length > 100) {
      errors.name = 'Category name must be less than 100 characters';
    }

    if (!description) {
      errors.description = 'Description is required for custom categories';
    } else if (description.length < 10) {
      errors.description = 'Description must be at least 10 characters';
    } else if (description.length > 500) {
      errors.description = 'Description must be less than 500 characters';
    }

    // Check for duplicate names
    const isDuplicate = value.some(cat => 
      cat.name.toLowerCase() === name.toLowerCase()
    );

    if (isDuplicate) {
      errors.name = 'A category with this name already exists';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    const customCategory: ScoringCategory = {
      id: `custom-${Date.now()}`,
      name: name,
      description: description,
      isDefault: false,
    };

    onChange([...value, customCategory]);
    
    // Clear form
    nameInput.value = '';
    descriptionInput.value = '';
    setShowAddForm(false);
    setFormErrors({});
  };

  const handleCategoryEdit = (categoryId: string, updates: Partial<ScoringCategory>) => {
    const newCategories = value.map(cat =>
      cat.id === categoryId ? { ...cat, ...updates } : cat
    );
    onChange(newCategories);
    setEditingCategory(null);
  };

  const handleCategoryDelete = (categoryId: string) => {
    const newCategories = value.filter(cat => cat.id !== categoryId);
    onChange(newCategories);
    setEditingDescriptions(prev => {
      const updated = { ...prev };
      delete updated[categoryId];
      return updated;
    });
  };

  const handleDescriptionEdit = (categoryId: string, newDescription: string) => {
    const newCategories = value.map(cat =>
      cat.id === categoryId ? { ...cat, description: newDescription } : cat
    );
    onChange(newCategories);
    setEditingDescriptions(prev => ({ ...prev, [categoryId]: newDescription }));
  };

  const startEditingDescription = (categoryId: string, currentDescription: string) => {
    setEditingDescriptions(prev => ({ ...prev, [categoryId]: currentDescription }));
  };

  const saveDescriptionEdit = (categoryId: string) => {
    const newDescription = editingDescriptions[categoryId];
    if (newDescription !== undefined) {
      handleDescriptionEdit(categoryId, newDescription);
      setEditingDescriptions(prev => {
        const updated = { ...prev };
        delete updated[categoryId];
        return updated;
      });
    }
  };

  const cancelDescriptionEdit = (categoryId: string) => {
    setEditingDescriptions(prev => {
      const updated = { ...prev };
      delete updated[categoryId];
      return updated;
    });
  };

  const handleCustomCategoryEditSave = (categoryId: string) => {
    const nameInput = document.getElementById(`edit-name-${categoryId}`) as HTMLInputElement;
    const descriptionInput = document.getElementById(`edit-description-${categoryId}`) as HTMLTextAreaElement;
    
    const name = nameInput?.value?.trim() || '';
    const description = descriptionInput?.value?.trim() || '';

    // Simple validation
    if (!name || !description) {
      alert('Name and description are required');
      return;
    }

    if (description.length < 10) {
      alert('Description must be at least 10 characters');
      return;
    }

    // Check for duplicate names (excluding current category)
    const isDuplicate = value.some(cat => 
      cat.id !== categoryId && 
      cat.name.toLowerCase() === name.toLowerCase()
    );

    if (isDuplicate) {
      alert('A category with this name already exists');
      return;
    }

    handleCategoryEdit(categoryId, { name, description });
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium mb-4">Scoring Categories</h3>
        <p className="text-sm text-gray-600 mb-4">
          Select default categories or add custom ones that will be used to evaluate pitches for this template.
          You can optionally customize the description for default categories.
        </p>
      </div>

      {/* Default Categories */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Default Categories</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {DEFAULT_CATEGORIES.map((category) => {
            const isSelected = value.some(cat => cat.id === category.id);
            const selectedCategory = value.find(cat => cat.id === category.id);
            const isEditingDesc = editingDescriptions[category.id] !== undefined;
            
            return (
              <div key={category.id} className="space-y-3">
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id={category.id}
                    checked={isSelected}
                    onCheckedChange={(checked) => 
                      handleDefaultCategoryToggle(category.id, checked as boolean)
                    }
                    className="mt-1"
                  />
                  <div className="flex-1">
                    <label 
                      htmlFor={category.id}
                      className="text-sm font-medium cursor-pointer"
                    >
                      {category.name}
                    </label>
                    
                    {isSelected && (
                      <div className="mt-2 space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            {isEditingDesc ? (
                              <div className="space-y-2">
                                <Textarea
                                  value={editingDescriptions[category.id]}
                                  onChange={(e) => setEditingDescriptions(prev => ({
                                    ...prev,
                                    [category.id]: e.target.value
                                  }))}
                                  className="text-sm"
                                  rows={3}
                                  placeholder="Enter custom description (optional)"
                                />
                                <div className="flex gap-2">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => saveDescriptionEdit(category.id)}
                                  >
                                    <Check className="h-3 w-3" />
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => cancelDescriptionEdit(category.id)}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-start justify-between">
                                <p className="text-sm text-gray-600 flex-1">
                                  {selectedCategory?.description || category.description}
                                </p>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => startEditingDescription(
                                    category.id, 
                                    selectedCategory?.description || category.description || ''
                                  )}
                                  className="ml-2 h-6 w-6 p-0"
                                >
                                  <Edit2 className="h-3 w-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                        
                        {selectedCategory?.description !== category.description && !isEditingDesc && (
                          <div className="text-xs text-blue-600 bg-blue-50 p-2 rounded">
                            Custom description applied
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Custom Categories */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Custom Categories</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAddForm(!showAddForm)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Custom
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add new category form */}
          {showAddForm && (
            <div className="border rounded-lg p-4 bg-gray-50 space-y-3">
              <div>
                <Input
                  id="custom-name"
                  placeholder="Category name (required)"
                  className={formErrors.name ? "border-red-500" : ""}
                />
                {formErrors.name && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.name}</p>
                )}
              </div>
              <div>
                <Textarea
                  id="custom-description"
                  placeholder="Category description (required for custom categories)"
                  rows={3}
                  className={formErrors.description ? "border-red-500" : ""}
                />
                {formErrors.description && (
                  <p className="text-red-500 text-xs mt-1">{formErrors.description}</p>
                )}
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleCustomCategoryAdd}
                >
                  Add Category
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowAddForm(false);
                    setFormErrors({});
                    const nameInput = document.getElementById('custom-name') as HTMLInputElement;
                    const descInput = document.getElementById('custom-description') as HTMLTextAreaElement;
                    if (nameInput) nameInput.value = '';
                    if (descInput) descInput.value = '';
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Existing custom categories */}
          {value.filter(cat => !cat.isDefault).map((category) => (
            <div key={category.id} className="border rounded-lg p-4">
              {editingCategory === category.id ? (
                <div className="space-y-3">
                  <Input
                    defaultValue={category.name}
                    id={`edit-name-${category.id}`}
                  />
                  <Textarea
                    defaultValue={category.description}
                    id={`edit-description-${category.id}`}
                    rows={3}
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleCustomCategoryEditSave(category.id)}
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingCategory(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h4 className="font-medium">{category.name}</h4>
                    <p className="text-sm text-gray-600 mt-1">{category.description}</p>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingCategory(category.id)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCategoryDelete(category.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {value.filter(cat => !cat.isDefault).length === 0 && !showAddForm && (
            <p className="text-sm text-gray-500 text-center py-4">
              No custom categories added yet.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Summary */}
      {value.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">Selected Categories ({value.length})</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {value.map((category) => (
              <div key={category.id} className="text-sm text-blue-800">
                • {category.name}
                {category.description !== DEFAULT_CATEGORIES.find(def => def.id === category.id)?.description && 
                 category.isDefault && (
                  <span className="text-xs text-blue-500 ml-1">(custom desc.)</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
