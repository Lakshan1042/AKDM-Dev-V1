import { Button, Card, CardContent, CardHeader, CardTitle } from '@akdm/ui';
import { CheckCircle2 } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>AKDM Supermarket Storefront</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600">
            Phase 0 foundation is initialized. Storefront modules will be added in upcoming phases.
          </p>
          <Button type="button">Foundation Ready</Button>
        </CardContent>
      </Card>
    </div>
  );
}
