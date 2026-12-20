import { Button, Card, CardContent, CardHeader, CardTitle } from '@akdm/ui';
import { Server } from 'lucide-react';

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Admin Dashboard
      </h1>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-5 w-5 text-emerald-600" />
            <span>AKDM Admin Portal</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600">
            Phase 0 foundation is initialized. Authentication and business modules will be added in upcoming phases.
          </p>
          <Button type="button" variant="outline">
            Foundation Ready
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
