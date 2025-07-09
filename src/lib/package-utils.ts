// Package mapping utility untuk mengambil detail package berdasarkan amount
export interface PackageDetails {
  name: string;
  points: number;
  price: number;
  originalPrice: number;
}

const pointPackages: Record<string, PackageDetails> = {
  "25000": {
    name: "Basic Package",
    points: 50,
    price: 25000,
    originalPrice: 30000,
  },
  "65000": {
    name: "Premium Package", 
    points: 150,
    price: 65000,
    originalPrice: 90000,
  },
  "120000": {
    name: "Professional Package",
    points: 300,
    price: 120000,
    originalPrice: 180000,
  },
  "175000": {
    name: "Mega Package",
    points: 500,
    price: 175000,
    originalPrice: 300000,
  }
};

export function getPackageDetailsByAmount(amount: string): PackageDetails | null {
  // Convert amount from decimal to integer for matching
  const amountInt = Math.floor(parseFloat(amount));
  const amountStr = amountInt.toString();
  
  return pointPackages[amountStr] || null;
}

export function getPackageDetailsByPoints(points: number): PackageDetails | null {
  for (const packageDetail of Object.values(pointPackages)) {
    if (packageDetail.points === points) {
      return packageDetail;
    }
  }
  return null;
}
