"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Coins, 
  CreditCard, 
  Star, 
  Check, 
  Loader2,
  Gift,
  Zap,
  Crown
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

interface BuyPointsRequest {
  order_id: string;
  item_details: {
    name: string;
    category: string;
    point_price: number;
    quantity: number;
  }[];
}

interface BuyPointsSuccessResponse {
  success: true;
  message: string;
  snap_url: string;
  token: string;
}

interface BuyPointsErrorResponse {
  success: false;
  error: string;
  message: string;
  details?: unknown;
}

type BuyPointsResponse = BuyPointsSuccessResponse | BuyPointsErrorResponse;

const pointPackages = [
  {
    id: "basic",
    name: "Basic Package",
    points: 50,
    price: 25000,
    originalPrice: 30000,
    category: "poin",
    popular: false,
    icon: <Coins className="h-6 w-6" />,
    color: "bg-blue-500",
    description: "Perfect for getting started",
    features: [
      "50 Practice Credits",
      "Basic AI Feedback",
      "Template Access"
    ]
  },
  {
    id: "premium",
    name: "Premium Package",
    points: 150,
    price: 65000,
    originalPrice: 90000,
    category: "poin",
    popular: true,
    icon: <Star className="h-6 w-6" />,
    color: "bg-yellow-500",
    description: "Most popular choice",
    features: [
      "150 Practice Credits",
      "Advanced AI Feedback",
      "Priority Support",
      "25% Bonus Credits"
    ]
  },
  {
    id: "professional",
    name: "Professional Package",
    points: 300,
    price: 120000,
    originalPrice: 180000,
    category: "poin",
    popular: false,
    icon: <Crown className="h-6 w-6" />,
    color: "bg-purple-500",
    description: "For serious practitioners",
    features: [
      "300 Practice Credits",
      "Premium AI Feedback",
      "Priority Support",
      "50% Bonus Credits",
      "Exclusive Templates"
    ]
  },
  {
    id: "mega",
    name: "Mega Package",
    points: 500,
    price: 175000,
    originalPrice: 300000,
    category: "poin",
    popular: false,
    icon: <Zap className="h-6 w-6" />,
    color: "bg-green-500",
    description: "Ultimate value package",
    features: [
      "500 Practice Credits",
      "Premium AI Feedback",
      "Priority Support",
      "100% Bonus Credits",
      "Exclusive Templates",
      "Personal Coach Session"
    ]
  }
];

function generateOrderId(): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `EP${timestamp}${random}`;
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price);
}

const handleBuyPoint = async (orderData: BuyPointsRequest): Promise<BuyPointsResponse> => {
  try {
    const response = await fetch('/api/point/buy-points', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(orderData)
    });

    const result: BuyPointsResponse = await response.json();
    return result;
  } catch (error) {
    console.error('Error buying points:', error);
    return {
      success: false,
      error: 'Network error',
      message: error instanceof Error ? error.message : 'Failed to connect to server'
    };
  }
}

export default function TopUpPage() {
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const handlePurchase = async (packageData: typeof pointPackages[0]) => {
    setIsLoading(packageData.id);
    
    try {
      const orderId = generateOrderId();
      
      const orderData: BuyPointsRequest = {
        order_id: orderId,
        item_details: [
          {
            name: packageData.name,
            category: packageData.category,
            point_price: packageData.points, // Send the number of points, not the price
            quantity: 1
          }
        ]
      };

      const result = await handleBuyPoint(orderData);
      
      if (result.success) {
        toast.success('Redirecting to payment...');
        // Redirect to payment page
        window.open(result.snap_url, '_blank', 'width=800,height=600,scrollbars=yes,resizable=yes');
      } else {
        toast.error(result.message || 'Failed to process payment');
      }
    } catch (error) {
      toast.error('An error occurred while processing your request');
      console.error('Purchase error:', error);
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <div className="dashboard-content transition-all duration-300 pt-12 md:pt-0">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="bg-yellow-100 p-3 rounded-full">
                <Coins className="h-8 w-8 text-yellow-600" />
              </div>
              <h1 className="text-3xl font-bold text-gray-900">Top Up Points</h1>
            </div>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Purchase practice credits to unlock more AI-powered feedback and improve your export pitching skills.
            </p>
          </motion.div>
        </div>

        {/* Point Packages Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {pointPackages.map((pkg, index) => (
            <motion.div
              key={pkg.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="relative"
            >
              {pkg.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 z-10">
                  <Badge className="bg-yellow-500 text-white px-4 py-1 text-sm font-medium">
                    <Star className="h-3 w-3 mr-1" />
                    Most Popular
                  </Badge>
                </div>
              )}
              
              <Card className={`h-full ${pkg.popular ? 'ring-2 ring-yellow-400 shadow-lg' : 'hover:shadow-md'} transition-all duration-300`}>
                <CardHeader className="text-center pb-4">
                  <div className={`${pkg.color} w-12 h-12 rounded-full flex items-center justify-center text-white mx-auto mb-4`}>
                    {pkg.icon}
                  </div>
                  <CardTitle className="text-xl font-bold">{pkg.name}</CardTitle>
                  <p className="text-sm text-gray-600">{pkg.description}</p>
                </CardHeader>
                
                <CardContent className="pt-0">
                  {/* Points Display */}
                  <div className="text-center mb-4">
                    <div className="text-3xl font-bold text-gray-900">{pkg.points}</div>
                    <div className="text-sm text-gray-600">Practice Credits</div>
                  </div>

                  {/* Price Display */}
                  <div className="text-center mb-6">
                    <div className="text-2xl font-bold text-gray-900">
                      {formatPrice(pkg.price)}
                    </div>
                    <div className="text-sm text-gray-500 line-through">
                      {formatPrice(pkg.originalPrice)}
                    </div>
                    <div className="text-sm font-medium text-green-600">
                      Save {Math.round(((pkg.originalPrice - pkg.price) / pkg.originalPrice) * 100)}%
                    </div>
                  </div>

                  {/* Features */}
                  <div className="space-y-2 mb-6">
                    {pkg.features.map((feature, featureIndex) => (
                      <div key={featureIndex} className="flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4 text-green-500 flex-shrink-0" />
                        <span className="text-gray-700">{feature}</span>
                      </div>
                    ))}
                  </div>

                  {/* Purchase Button */}
                  <Button
                    onClick={() => handlePurchase(pkg)}
                    disabled={isLoading !== null}
                    className={`w-full ${pkg.popular ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-gray-900 hover:bg-gray-800'} text-white`}
                  >
                    {isLoading === pkg.id ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-4 w-4 mr-2" />
                        Purchase Now
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Features Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-12"
        >
          <Card className="bg-gradient-to-r from-yellow-50 to-yellow-100 border-yellow-200">
            <CardContent className="p-8">
              <div className="text-center mb-6">
                <Gift className="h-8 w-8 text-yellow-600 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                  What You Get With Your Credits
                </h2>
                <p className="text-gray-600">
                  Every credit unlocks powerful AI-driven features to improve your export pitching skills
                </p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="bg-yellow-200 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Zap className="h-6 w-6 text-yellow-700" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">AI Feedback</h3>
                  <p className="text-sm text-gray-600">
                    Get detailed AI-powered analysis of your pitch performance with actionable insights
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="bg-yellow-200 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Star className="h-6 w-6 text-yellow-700" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Practice Sessions</h3>
                  <p className="text-sm text-gray-600">
                    Unlimited access to industry-specific templates and scenarios
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="bg-yellow-200 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Crown className="h-6 w-6 text-yellow-700" />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-2">Progress Tracking</h3>
                  <p className="text-sm text-gray-600">
                    Monitor your improvement over time with detailed performance analytics
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Security Notice */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="mt-8 text-center"
        >
          <p className="text-sm text-gray-500">
            🔒 Secure payment processing • 💳 Multiple payment methods supported • 📱 Mobile-friendly checkout
          </p>
        </motion.div>
      </div>
    </div>
  );
}