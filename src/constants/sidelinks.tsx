import { Home, Mic, Settings, FileText, BarChart, Coins } from 'lucide-react';

export const menuItems = [
    { icon: Home, label: 'Dashboard', href: '/dashboard' },
    { icon: Mic, label: 'Practice', href: '/dashboard/practice' },
    { icon: BarChart, label: 'My Feedback', href: '/dashboard/my-feedback' },
    { icon: FileText, label: 'Templates', href: '/dashboard/templates' },
    { icon: Coins, label: 'Top Up', href: '/dashboard/point/topup' },
    { icon: Settings, label: 'Settings', href: '/dashboard/settings' },
  ];