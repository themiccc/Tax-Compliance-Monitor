import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { 
  useGetCompliance, 
  getGetComplianceQueryKey,
  useDeleteCompliance,
  useAiDescribeCompliance,
  useAiRecommendCompliance,
  useAiGenerateReport
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Bot, 
  FileText, 
  AlertTriangle, 
  CheckCircle,
  Clock,
  Info
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function ComplianceDetail() {
  const [, setLocation] = useLocation();
  const { id } = useParams();
  const complianceId = parseInt(id!);
  const { toast } = useToast();

  const { data: record, isLoading } = useGetCompliance(
    complianceId,
    { query: { enabled: !!complianceId, queryKey: getGetComplianceQueryKey(complianceId) } }
  );

  const deleteMutation = useDeleteCompliance();
  const aiDescribe = useAiDescribeCompliance();
  const aiRecommend = useAiRecommendCompliance();
  const aiReport = useAiGenerateReport();

  const [activeTab, setActiveTab] = useState("details");

  const handleDelete = () => {
    deleteMutation.mutate({ id: complianceId }, {
      onSuccess: () => {
        toast({ title: "Deleted", description: "Compliance record has been deleted." });
        setLocation("/compliance");
      },
      onError: (err: any) => {
        toast({ variant: "destructive", title: "Error", description: err.message || "Failed to delete record." });
      }
    });
  };

  const runAiAnalysis = () => {
    setActiveTab("ai");
    aiDescribe.mutate({ data: { recordId: complianceId } });
    aiRecommend.mutate({ data: { recordId: complianceId } });
    aiReport.mutate({ data: { recordId: complianceId } });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "compliant":
        return <Badge className="bg-green-500 hover:bg-green-600">Compliant</Badge>;
      case "non_compliant":
        return <Badge className="bg-red-500 hover:bg-red-600">Non-Compliant</Badge>;
      case "pending":
        return <Badge className="bg-yellow-500 hover:bg-yellow-600">Pending</Badge>;
      case "under_review":
        return <Badge className="bg-blue-500 hover:bg-blue-600">Under Review</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high": return "text-red-500 bg-red-50 dark:bg-red-950/20";
      case "medium": return "text-yellow-600 bg-yellow-50 dark:bg-yellow-950/20";
      case "low": return "text-blue-500 bg-blue-50 dark:bg-blue-950/20";
      default: return "text-gray-500 bg-gray-50 dark:bg-gray-900";
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Loading record details...</div>;
  }

  if (!record) {
    return <div className="p-8 text-center text-red-500">Record not found.</div>;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/compliance")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{record.businessName}</h2>
            <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
              <span className="font-mono">{record.gstin}</span>
              <span>•</span>
              <span>{record.taxPeriod}</span>
              <span>•</span>
              {getStatusBadge(record.status)}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={runAiAnalysis} disabled={aiDescribe.isPending || aiRecommend.isPending}>
            <Bot className="h-4 w-4 mr-2" />
            AI Analysis
          </Button>
          <Button variant="outline" onClick={() => setLocation(`/compliance/${record.id}/edit`)}>
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
          
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete the compliance record.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="details">Record Details</TabsTrigger>
          <TabsTrigger value="ai">AI Insights</TabsTrigger>
        </TabsList>
        
        <TabsContent value="details" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader>
                <CardTitle>Financial Details</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Taxable Amount</p>
                  <p className="text-2xl font-bold">₹{record.taxableAmount.toLocaleString('en-IN')}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">GST Amount</p>
                  <p className="text-2xl font-bold">₹{record.gstAmount.toLocaleString('en-IN')}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Amount</p>
                  <p className="text-2xl font-bold">₹{(record.totalAmount || (record.taxableAmount + record.gstAmount)).toLocaleString('en-IN')}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-muted-foreground">GST Type</p>
                  <p className="text-lg font-semibold">{record.gstType}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Compliance Score</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center py-6">
                <div className={`text-5xl font-extrabold mb-2 ${
                  record.complianceScore >= 90 ? 'text-green-500' :
                  record.complianceScore >= 70 ? 'text-yellow-500' : 'text-red-500'
                }`}>
                  {record.complianceScore}
                </div>
                <p className="text-sm text-muted-foreground">out of 100</p>
                
                <div className="w-full mt-6 space-y-3">
                  <div className="flex justify-between items-center text-sm border-b pb-2">
                    <span className="text-muted-foreground">Due Date</span>
                    <span className="font-medium">{record.dueDate ? new Date(record.dueDate).toLocaleDateString() : 'N/A'}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-b pb-2">
                    <span className="text-muted-foreground">Filed Date</span>
                    <span className="font-medium">{record.filedDate ? new Date(record.filedDate).toLocaleDateString() : 'N/A'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {(record.remarks || record.aiDescription) && (
            <Card>
              <CardHeader>
                <CardTitle>Notes & Remarks</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {record.remarks && (
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground mb-1">Manual Remarks</h4>
                    <p className="text-sm bg-muted/50 p-4 rounded-md whitespace-pre-wrap">{record.remarks}</p>
                  </div>
                )}
                {record.aiDescription && (
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground mb-1 flex items-center">
                      <Bot className="h-3 w-3 mr-1" /> AI Generated Summary
                    </h4>
                    <p className="text-sm bg-primary/5 p-4 rounded-md whitespace-pre-wrap">{record.aiDescription}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="ai" className="mt-6 space-y-6">
          {!aiDescribe.data && !aiDescribe.isPending && (
            <div className="text-center py-12 border rounded-lg bg-muted/30">
              <Bot className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium">No AI Analysis yet</h3>
              <p className="text-sm text-muted-foreground mb-4">Run an AI analysis to get intelligent insights about this compliance record.</p>
              <Button onClick={runAiAnalysis}>Run Analysis</Button>
            </div>
          )}

          {aiDescribe.isPending && (
            <Card>
              <CardContent className="py-12 text-center">
                <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-muted-foreground animate-pulse">Analyzing compliance record data...</p>
              </CardContent>
            </Card>
          )}

          {aiDescribe.data && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-primary" />
                  Compliance Assessment
                  {aiDescribe.data.riskLevel === 'high' && <Badge variant="destructive" className="ml-3">High Risk</Badge>}
                  {aiDescribe.data.riskLevel === 'medium' && <Badge variant="outline" className="ml-3 text-yellow-600 border-yellow-600">Medium Risk</Badge>}
                  {aiDescribe.data.riskLevel === 'low' && <Badge variant="outline" className="ml-3 text-green-600 border-green-600">Low Risk</Badge>}
                </CardTitle>
                <CardDescription>
                  Generated at {new Date(aiDescribe.data.generatedAt).toLocaleString()}
                  {aiDescribe.data.isFallback && " (using fallback logic)"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed">{aiDescribe.data.description}</p>
              </CardContent>
            </Card>
          )}

          {aiRecommend.data && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center">
                  <CheckCircle className="h-5 w-5 mr-2 text-primary" />
                  Recommended Actions
                </CardTitle>
                <CardDescription>
                  Actionable steps based on current compliance status
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {aiRecommend.data.recommendations.map((rec, i) => (
                    <div key={i} className={`p-4 rounded-lg border flex gap-3 ${getPriorityColor(rec.priority)} border-transparent`}>
                      <div className="mt-0.5">
                        {rec.priority === 'high' ? <AlertTriangle className="h-5 w-5" /> : 
                         rec.priority === 'medium' ? <Clock className="h-5 w-5" /> : 
                         <Info className="h-5 w-5" />}
                      </div>
                      <div>
                        <h4 className="font-semibold text-sm capitalize">{rec.actionType.replace(/_/g, ' ')}</h4>
                        <p className="text-sm mt-1 opacity-90">{rec.description}</p>
                      </div>
                    </div>
                  ))}
                  {aiRecommend.data.recommendations.length === 0 && (
                    <p className="text-sm text-muted-foreground italic">No specific recommendations at this time.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {aiReport.data && (
            <Card>
              <CardHeader className="pb-3 bg-muted/30 border-b">
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2 text-primary" />
                  {aiReport.data.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-2">Summary</h4>
                  <p className="text-sm">{aiReport.data.summary}</p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-2">Overview</h4>
                  <p className="text-sm">{aiReport.data.overview}</p>
                </div>
                
                <div>
                  <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-2">Key Items</h4>
                  <ul className="list-disc pl-5 space-y-1">
                    {aiReport.data.keyItems.map((item, i) => (
                      <li key={i} className="text-sm">{item}</li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
