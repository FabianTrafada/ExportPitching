"use client";

import { Input } from "@/components/ui/input";
import { UserButtonEEI } from "@/components/auth/UserButtonEEI";

interface UserSettingsFormProps {
  initialData: {
    name: string;
    email: string;
    imageUrl: string;
    username?: string;
  };
}

export default function UserSettingsForm({ initialData }: UserSettingsFormProps) {
  return (
    <div className="space-y-8">
      <div className="flex items-center">
        <div className="flex justify-center items-center ml-5 h-16 w-16">
          <UserButtonEEI />
        </div>
        <div>
          <h3 className="font-medium">Profile Picture</h3>
          <p className="text-sm text-gray-500">
            Managed by your account provider
          </p>
        </div>
      </div>
      
      {/* Profile Information - Read Only */}
      <div className="space-y-4">
        <div>
          <h3 className="text-md font-medium">Profile Information</h3>
          <p className="text-sm text-gray-500">Your profile information is read-only</p>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Display Name
          </label>
          <Input
            type="text"
            value={initialData.name}
            disabled
            className="bg-gray-50"
            placeholder="Your Name"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Username
          </label>
          <Input
            type="text"
            value={initialData.username || ""}
            disabled
            className="bg-gray-50"
            placeholder="username"
          />
          <p className="mt-1 text-xs text-gray-500">
            Your username is used for your profile URL.
          </p>
        </div>
      </div>
      
      {/* Email Information - Read Only */}
      <div className="space-y-4">
        <div>
          <h3 className="text-md font-medium">Email Address</h3>
          <p className="text-sm text-gray-500">Your email address is read-only</p>
        </div>
        
        <div>
          <Input
            type="email"
            value={initialData.email}
            disabled
            className="bg-gray-50"
          />
          <p className="mt-1 text-xs text-gray-500">
            This is the email address associated with your account.
          </p>
        </div>
      </div>
    </div>
  );
} 