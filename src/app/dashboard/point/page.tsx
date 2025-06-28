import { Button } from "@/components/ui/button"
import Link from "next/link"

const page = () => {
  return (
    <Link href="/dashboard/point/topup">
      <Button>Top Up Points</Button>
    </Link>
  )
}

export default page