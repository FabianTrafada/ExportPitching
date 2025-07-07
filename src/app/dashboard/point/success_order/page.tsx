"use client";

import { useEffect, useState, Suspense } from "react";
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
  Trophy
} from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

interface OrderDetails {
  orderId: string;
  packageName: string;
  points: number;
  amount: number;
  timestamp: string;
}

const SuccessOrderContent = () => {
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [showConfetti, setShowConfetti] = useState(true);
  const searchParams = useSearchParams();

  useEffect(() => {
    // Get order details from URL params or localStorage
    const orderId = searchParams.get('order_id') || 'EP' + Date.now();
    const packageName = searchParams.get('package') || 'Premium Package';
    const points = parseInt(searchParams.get('points') || '150');
    const amount = parseInt(searchParams.get('amount') || '65000');

    setOrderDetails({
      orderId,
      packageName,
      points,
      amount,
      timestamp: new Date().toISOString()
    });

    // Hide confetti after animation
    const timer = setTimeout(() => setShowConfetti(false), 3000);
    return () => clearTimeout(timer);
  }, [searchParams]);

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
                  x: Math.random() * window.innerWidth,
                  y: -10,
                  rotate: 0,
                }}
                animate={{
                  y: window.innerHeight + 10,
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

        {/* Success Header */}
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
              className="bg-green-100 p-4 rounded-full"
            >
              <CheckCircle className="h-12 w-12 text-green-600" />
            </motion.div>
            <div>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.5 }}
                className="text-4xl font-bold text-gray-900"
              >
                Payment Successful!
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.5 }}
                className="text-lg text-gray-600 mt-2"
              >
                Your points have been added to your account
              </motion.p>
            </div>
          </div>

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
        </motion.div>

        {/* Order Details Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="mb-8"
        >
          <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl">
                <Trophy className="h-6 w-6 text-green-600" />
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
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">Credits Purchased</label>
                    <div className="flex items-center gap-2">
                      <Coins className="h-5 w-5 text-yellow-600" />
                      <p className="text-lg font-semibold text-gray-900">{orderDetails.points} Credits</p>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">Amount Paid</label>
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

        {/* What's Next Section */}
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

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
          className="flex flex-col sm:flex-row gap-4 justify-center"
        >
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
              <p className="text-sm text-gray-600 mb-2">
                Need help or have questions about your purchase?
              </p>
              <div className="flex items-center justify-center gap-4 text-sm">
                <span className="text-gray-500">📧 support@pitch.exportpitch.id</span>
              </div>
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