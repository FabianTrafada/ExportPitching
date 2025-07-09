"use client";

import React, { useEffect, useState, Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle, 
  Coins, 
  Gift, 
  Star, 
  ArrowRight, 
  Download,
  Zap,
  Crown,
  Sparkles,
  Trophy,
  AlertCircle,
  XCircle
} from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { getOrderByTransactionId } from "@/actions/order.actions";
import { getPackageDetailsByAmount } from "@/lib/package-utils";

interface OrderDetails {
  orderId: string;
  packageName: string;
  points: number;
  amount: number;
  timestamp: string;
  status: string;
  isValid: boolean;
}

const SuccessOrderContent = () => {
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  const fetchOrderDetails = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const orderId = searchParams.get('order_id');
      
      if (!orderId) {
        setError('Order ID is required');
        setIsLoading(false);
        return;
      }

      // Fetch order data from database
      const orderData = await getOrderByTransactionId(orderId);
      
      if (!orderData) {
        setError('Order not found');
        setIsLoading(false);
        return;
      }

      // Get package details based on amount
      const packageDetails = getPackageDetailsByAmount(orderData.amount);
      
      if (!packageDetails) {
        setError('Package details not found');
        setIsLoading(false);
        return;
      }

      const newOrderDetails = {
        orderId: orderData.transactionId,
        packageName: packageDetails.name,
        points: packageDetails.points,
        amount: packageDetails.price,
        timestamp: orderData.createdAt?.toISOString() || new Date().toISOString(),
        status: orderData.status,
        isValid: orderData.status === 'completed'
      };

      setOrderDetails(newOrderDetails);

      // Show confetti only if payment is successful
      if (orderData.status === 'completed') {
        setShowConfetti(true);
        const timer = setTimeout(() => setShowConfetti(false), 3000);
        return () => clearTimeout(timer);
      }

    } catch (err) {
      console.error('Error fetching order details:', err);
      setError('Failed to load order details');
    } finally {
      setIsLoading(false);
    }
  }, [searchParams]);

  // Initial load
  useEffect(() => {
    fetchOrderDetails();
  }, [fetchOrderDetails]);

  // Auto-refresh for pending orders
  useEffect(() => {
    if (!orderDetails?.orderId || orderDetails.status !== 'pending') {
      return;
    }

    const checkOrderStatus = async () => {
      try {
        const response = await fetch(`/api/point/order-status?order_id=${orderDetails.orderId}`);
        const data = await response.json();
        
        if (data.success && data.status !== orderDetails.status) {
          // Status has changed, refresh order details
          fetchOrderDetails();
        }
      } catch (error) {
        console.error('Error checking order status:', error);
      }
    };

    const interval = setInterval(checkOrderStatus, 10000); // Check every 10 seconds
    return () => clearInterval(interval);
  }, [orderDetails?.orderId, orderDetails?.status, fetchOrderDetails]);

  const formatPrice = (price: number): string => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const formatDate = (dateString: string): string => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (isLoading) {
    return (
      <div className="dashboard-content transition-all duration-300 pt-12 md:pt-0">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading order details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-content transition-all duration-300 pt-12 md:pt-0">
        <div className="max-w-2xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="bg-red-50 border border-red-200 rounded-lg p-8"
          >
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="bg-red-100 p-3 rounded-full">
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
              <h1 className="text-2xl font-bold text-red-900">Order Not Found</h1>
            </div>
            <p className="text-red-700 mb-6">{error}</p>
            <Link href="/dashboard/point/topup">
              <Button className="bg-yellow-500 hover:bg-yellow-600">
                Back to Top Up
              </Button>
            </Link>
          </motion.div>
        </div>
      </div>
    );
  }

  if (!orderDetails) {
    return (
      <div className="dashboard-content transition-all duration-300 pt-12 md:pt-0">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading order details...</p>
          </div>
        </div>
      </div>
    );
  }

  // Show different content based on order status
  const isSuccess = orderDetails.status === 'completed';
  const isPending = orderDetails.status === 'pending';
  const isFailed = orderDetails.status === 'failed';

  return (
    <div className="dashboard-content transition-all duration-300 pt-12 md:pt-0">
      <div className="max-w-4xl mx-auto">
        {/* Confetti Animation */}
        {showConfetti && (
          <div className="fixed inset-0 pointer-events-none z-50">
            {[...Array(50)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-2 h-2 bg-yellow-400 rounded-full"
                initial={{
                  x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1200),
                  y: -10,
                  rotate: 0,
                }}
                animate={{
                  y: typeof window !== 'undefined' ? window.innerHeight + 10 : 800,
                  rotate: 360,
                }}
                transition={{
                  duration: 3,
                  delay: Math.random() * 2,
                  ease: "easeOut",
                }}
              />
            ))}
          </div>
        )}

        {/* Status Header */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, type: "spring", bounce: 0.4 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center gap-3 mb-6">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, duration: 0.5, type: "spring", bounce: 0.6 }}
              className={`p-4 rounded-full ${
                isSuccess ? 'bg-green-100' : isPending ? 'bg-yellow-100' : 'bg-red-100'
              }`}
            >
              {isSuccess && <CheckCircle className="h-12 w-12 text-green-600" />}
              {isPending && <AlertCircle className="h-12 w-12 text-yellow-600" />}
              {isFailed && <XCircle className="h-12 w-12 text-red-600" />}
            </motion.div>
            <div>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                className="text-4xl font-bold text-gray-900"
              >
                {isSuccess && "Payment Successful!"}
                {isPending && "Payment Pending"}
                {isFailed && "Payment Failed"}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="text-lg text-gray-600 mt-2"
              >
                {isSuccess && "Your points have been added to your account"}
                {isPending && "Your payment is being processed"}
                {isFailed && "There was an issue with your payment"}
              </motion.p>
            </div>
          </div>

          {isSuccess && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="flex items-center justify-center gap-2 mb-4"
            >
              <Sparkles className="h-5 w-5 text-yellow-500" />
              <Badge className="bg-yellow-500 text-white px-6 py-2 text-lg font-semibold">
                +{orderDetails.points} Credits Added
              </Badge>
              <Sparkles className="h-5 w-5 text-yellow-500" />
            </motion.div>
          )}

          {isPending && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              className="flex items-center justify-center gap-2 mb-4"
            >
              <Badge className="bg-yellow-500 text-white px-6 py-2 text-lg font-semibold">
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Payment Processing...
                </div>
              </Badge>
            </motion.div>
          )}
        </motion.div>

        {/* Order Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="mb-8"
        >
          <Card className={`shadow-lg ${
            isSuccess ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200' :
            isPending ? 'bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200' :
            'bg-gradient-to-r from-red-50 to-rose-50 border-red-200'
          }`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Trophy className={`h-6 w-6 ${
                  isSuccess ? 'text-green-600' :
                  isPending ? 'text-yellow-600' :
                  'text-red-600'
                }`} />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Order ID</label>
                    <p className="text-lg font-mono text-gray-900">{orderDetails.orderId}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Package</label>
                    <p className="text-lg font-semibold text-gray-900">{orderDetails.packageName}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Status</label>
                    <Badge className={`${
                      isSuccess ? 'bg-green-500' :
                      isPending ? 'bg-yellow-500' :
                      'bg-red-500'
                    } text-white`}>
                      {orderDetails.status.charAt(0).toUpperCase() + orderDetails.status.slice(1)}
                    </Badge>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Credits {isSuccess ? 'Added' : 'Ordered'}</label>
                    <div className="flex items-center gap-2">
                      <Coins className="h-5 w-5 text-yellow-600" />
                      <p className="text-lg font-semibold text-gray-900">{orderDetails.points} Credits</p>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Amount {isSuccess ? 'Paid' : 'Due'}</label>
                    <p className="text-lg font-semibold text-gray-900">{formatPrice(orderDetails.amount)}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Date & Time</label>
                    <p className="text-sm text-gray-700">{formatDate(orderDetails.timestamp)}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* What's Next Section - Only show for successful payments */}
        {isSuccess && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.5 }}
            className="mb-8"
          >
            <Card className="bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Zap className="h-6 w-6 text-yellow-600" />
                  What&apos;s Next?
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="text-center p-4 bg-white rounded-lg shadow-sm border"
                  >
                    <div className="bg-blue-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Star className="h-6 w-6 text-blue-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2">Start Practicing</h3>
                    <p className="text-sm text-gray-600 mb-3">
                      Use your credits to practice with AI-powered feedback
                    </p>
                    <Link href="/dashboard">
                      <Button size="sm" className="w-full bg-blue-600 hover:bg-blue-700">
                        Browse Templates
                      </Button>
                    </Link>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="text-center p-4 bg-white rounded-lg shadow-sm border"
                  >
                    <div className="bg-purple-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Crown className="h-6 w-6 text-purple-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2">View Progress</h3>
                    <p className="text-sm text-gray-600 mb-3">
                      Track your improvement and performance analytics
                    </p>
                    <Link href="/dashboard/my-feedback">
                      <Button size="sm" variant="outline" className="w-full">
                        View Analytics
                      </Button>
                    </Link>
                  </motion.div>

                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="text-center p-4 bg-white rounded-lg shadow-sm border"
                  >
                    <div className="bg-green-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Gift className="h-6 w-6 text-green-600" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-2">Need More?</h3>
                    <p className="text-sm text-gray-600 mb-3">
                      Get bonus credits with our larger packages
                    </p>
                    <Link href="/dashboard/point/topup">
                      <Button size="sm" variant="outline" className="w-full">
                        Buy More Credits
                      </Button>
                    </Link>
                  </motion.div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
          {isSuccess && (
            <>
              <Link href="/dashboard">
                <Button className="w-full sm:w-auto bg-yellow-500 hover:bg-yellow-600 text-white px-8 py-3 text-lg">
                  <Star className="h-5 w-5 mr-2" />
                  Start Practicing Now
                  <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </Link>
              
              <Button 
                variant="outline" 
                className="w-full sm:w-auto px-8 py-3 text-lg"
                onClick={() => window.print()}
              >
                <Download className="h-5 w-5 mr-2" />
                Download Receipt
              </Button>
            </>
          )}

          {isPending && (
            <>
              <Button 
                onClick={() => window.location.reload()}
                className="w-full sm:w-auto bg-yellow-500 hover:bg-yellow-600 text-white px-8 py-3 text-lg"
              >
                <AlertCircle className="h-5 w-5 mr-2" />
                Refresh Status
              </Button>
              
              <Link href="/dashboard">
                <Button variant="outline" className="w-full sm:w-auto px-8 py-3 text-lg">
                  <ArrowRight className="h-5 w-5 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
            </>
          )}

          {isFailed && (
            <>
              <Link href="/dashboard/point/topup">
                <Button className="w-full sm:w-auto bg-yellow-500 hover:bg-yellow-600 text-white px-8 py-3 text-lg">
                  <ArrowRight className="h-5 w-5 mr-2" />
                  Try Again
                </Button>
              </Link>
              
              <Link href="/dashboard">
                <Button variant="outline" className="w-full sm:w-auto px-8 py-3 text-lg">
                  Back to Dashboard
                </Button>
              </Link>
            </>
          )}
        </motion.div>

        {/* Support Notice */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.5 }}
          className="mt-12 text-center"
        >
          <Card className="bg-gray-50 border-gray-200">
            <CardContent className="p-6">
              {isSuccess && (
                <>
                  <p className="text-sm text-gray-600 mb-2">
                    Need help or have questions about your purchase?
                  </p>
                  <div className="flex items-center justify-center gap-4 text-sm">
                    <span className="text-gray-500">📧 support@pitch.exportpitch.id</span>
                  </div>
                </>
              )}
              
              {isPending && (
                <>
                  <p className="text-sm text-gray-600 mb-2">
                    Your payment is being processed. This usually takes a few minutes.
                  </p>
                  <p className="text-sm text-gray-600 mb-2">
                    If you have questions, please contact us:
                  </p>
                  <div className="flex items-center justify-center gap-4 text-sm">
                    <span className="text-gray-500">📧 support@pitch.exportpitch.id</span>
                  </div>
                </>
              )}
              
              {isFailed && (
                <>
                  <p className="text-sm text-gray-600 mb-2">
                    Payment failed. Please try again or contact support for assistance.
                  </p>
                  <div className="flex items-center justify-center gap-4 text-sm">
                    <span className="text-gray-500">📧 support@pitch.exportpitch.id</span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};

const LoadingFallback = () => (
  <div className="dashboard-content transition-all duration-300 pt-12 md:pt-0">
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-yellow-500 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading order details...</p>
      </div>
    </div>
  </div>
);

const SuccessOrderPage = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <SuccessOrderContent />
    </Suspense>
  );
};

export default SuccessOrderPage;