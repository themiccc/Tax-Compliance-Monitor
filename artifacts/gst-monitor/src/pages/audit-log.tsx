import { useState } from "react";
import { useListAuditLogs, getListAuditLogsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AuditLog() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useListAuditLogs(
    { page, limit: 15 },
    { query: { queryKey: getListAuditLogsQueryKey({ page, limit: 15 }) } }
  );

  const getActionBadge = (action: string) => {
    switch (action) {
      case "created": return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Created</Badge>;
      case "updated": return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Updated</Badge>;
      case "deleted": return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Deleted</Badge>;
      case "ai_describe": 
      case "ai_recommend": 
      case "ai_report": 
        return <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">AI Action</Badge>;
      case "exported": return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200">Exported</Badge>;
      default: return <Badge variant="outline">{action}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Audit Log</h2>
        <p className="text-muted-foreground">System-wide record of all actions and modifications.</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="py-8 text-center text-muted-foreground">Loading audit logs...</div>
          ) : (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(data?.logs || []).map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell>{getActionBadge(log.action)}</TableCell>
                        <TableCell className="text-sm font-medium">
                          {log.entityType} #{log.entityId}
                        </TableCell>
                        <TableCell className="text-sm">{log.performedBy}</TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-xs truncate" title={log.details || ""}>
                          {log.details || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                    {data?.logs.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                          No audit logs found.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
              
              {data && data.total > 0 && (
                <div className="flex items-center justify-between mt-4">
                  <div className="text-sm text-muted-foreground">
                    Showing {((page - 1) * 15) + 1} to {Math.min(page * 15, data.total)} of {data.total} entries
                  </div>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setPage(p => Math.max(1, p - 1))}
                      disabled={page === 1}
                    >
                      Previous
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setPage(p => p + 1)}
                      disabled={page * 15 >= data.total}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
