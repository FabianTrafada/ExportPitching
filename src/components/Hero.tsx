"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";

export default function Hero() {
  const blob1Ref = useRef<HTMLDivElement>(null);
  const blob2Ref = useRef<HTMLDivElement>(null);

  // Slow, random drift for background blobs
  useEffect(() => {
    const ease = "cubic-bezier(.22,.61,.36,1)";

    function rand(min: number, max: number) {
      return Math.random() * (max - min) + min;
    }

    function drift(el: HTMLElement | null, radius = 60) {
      if (!el) return 0;
      const x = rand(-radius, radius);
      const y = rand(-radius, radius);
      const duration = rand(14000, 22000); // 14s - 22s
      el.style.transition = `transform ${duration}ms ${ease}`;
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      return window.setTimeout(() => {
        drift(el, radius);
      }, duration);
    }

    const t1 = drift(blob1Ref.current, 70);
    const t2 = drift(blob2Ref.current, 90);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);
  return (
    <section
      className="relative overflow-hidden"
      aria-labelledby="hero-heading"
    >
      {/* Background with overlay and subtle aurora/blur accents */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/90 to-white/70" />
        {/* Soft aurora blobs for depth */}
        <div ref={blob1Ref} className="absolute -top-24 -left-24 h-72 w-72 rounded-full bg-yellow-400/20 blur-3xl will-change-transform" />
        <div ref={blob2Ref} className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-yellow-400/10 blur-3xl will-change-transform" />
      </div>

      <div className="container mx-auto px-4 py-20 md:py-32 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <motion.p
              className="text-yellow-400 text-xl md:text-2xl font-bold mb-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              EXPORTPITCH AI
            </motion.p>
            <motion.h1
              id="hero-heading"
              className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6 text-gray-900"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              Master Your Export Pitch With AI Training
            </motion.h1>
            <motion.p
              className="text-lg md:text-xl text-gray-600 mb-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            >
              Elevate your international sales skills and confidently present
              Indonesian products to global markets with our AI-powered pitch
              training.
            </motion.p>
            <motion.div
              className="flex flex-col sm:flex-row gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.8 }}
            >
              <Button className="bg-yellow-400 hover:bg-yellow-500 text-black font-medium text-lg px-8 py-6">
                <Link href="/sign-in">
                  Get Started
                </Link>
              </Button>
              <Button
                variant={"outline"}
                className="bg-white text-gray-800 font-medium text-lg px-8 py-6"
              >
                <Link href="#features">
                  Learn More
                </Link>
              </Button>
            </motion.div>
          </motion.div>
          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <div className="relative h-[400px] md:h-[500px] w-full">
              {/* Parallax decorative ring (no card-like styling) */}
              <div className="absolute inset-0 bg-[radial-gradient(closest-side,rgba(234,179,8,0.15),transparent_80%)]" />
              <Image
                src="/hero-illustration.png"
                alt="Illustration of ExportPitch AI platform showing an Indonesian exporter using AI-powered system to enhance international presentation skills"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-contain will-change-transform animate-float"
                priority
                loading="eager"
                quality={90}
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
