import { useAiHealth, getAiHealthQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bot, CheckCircle2, AlertCircle, Clock, Server } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AiHealth() {
  const { data, isLoading } = useAiHealth({ query: { queryKey: getAiHealthQueryKey() } });

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Checking AI service status...</div>;
  }

  const isHealthy = data?.status === 'ok';

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">AI Service Health</h2>
        <p className="text-muted-foreground">Monitor the status and performance of AI integration services.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="md:col-span-2">
          <CardHeader className="pb-3 border-b bg-muted/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${isHealthy ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                  <Bot className="h-6 w-6" />
                </div>
                <div>
                  <CardTitle className="text-xl">System Status</CardTitle>
                  <CardDescription>Primary AI reasoning engine</CardDescription>
                </div>
              </div>
              {isHealthy ? (
                <Badge className="bg-green-500 text-white px-3 py-1 text-sm"><CheckCircle2 className="w-4 h-4 mr-1"/> Operational</Badge>
              ) : (
                <Badge variant="destructive" className="px-3 py-1 text-sm"><AlertCircle className="w-4 h-4 mr-1"/> Degraded</Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="flex flex-col items-center justify-center p-4 border rounded-lg bg-card">
                <Server className="h-6 w-6 text-muted-foreground mb-2" />
                <span className="text-sm font-medium text-muted-foreground">Active Model</span>
                <span className="text-lg font-bold mt-1">{data?.model || 'Unknown'}</span>
              </div>
              <div className="flex flex-col items-center justify-center p-4 border rounded-lg bg-card">
                <Clock className="h-6 w-6 text-muted-foreground mb-2" />
                <span className="text-sm font-medium text-muted-foreground">Uptime</span>
                <span className="text-lg font-bold mt-1">{data?.uptime ? `${data.uptime.toFixed(2)}%` : 'N/A'}</span>
              </div>
              <div className="flex flex-col items-center justify-center p-4 border rounded-lg bg-card">
                <Bot className="h-6 w-6 text-muted-foreground mb-2" />
                <span className="text-sm font-medium text-muted-foreground">Avg Response</span>
                <span className="text-lg font-bold mt-1">{data?.avgResponseTime ? `${data.avgResponseTime}ms` : 'N/A'}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Service Capabilities</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span className="text-sm font-medium">Compliance Risk Assessment</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span className="text-sm font-medium">Actionable Recommendations</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span className="text-sm font-medium">Automated Reporting</span>
              </li>
              <li className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-500" />
                <span className="text-sm font-medium">Fallback Local Logic (Resiliency)</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Integration Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Provider</span>
              <span className="font-medium">OpenAI via Replit</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Endpoint</span>
              <span className="font-mono text-xs">/api/ai/*</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Mode</span>
              <span className="font-medium">Synchronous API</span>
            </div>
            <div className="flex justify-between pb-2">
              <span className="text-muted-foreground">Last Checked</span>
              <span className="font-medium">{new Date().toLocaleTimeString()}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
