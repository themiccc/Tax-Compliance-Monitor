import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { 
  useGetCompliance, 
  getGetComplianceQueryKey, 
  useCreateCompliance, 
  useUpdateCompliance,
  ComplianceInputGstType,
  ComplianceInputStatus
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft } from "lucide-react";

const complianceSchema = z.object({
  businessName: z.string().min(2, "Business name is required"),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Invalid GSTIN format"),
  gstType: z.enum([
    ComplianceInputGstType.CGST, 
    ComplianceInputGstType.SGST, 
    ComplianceInputGstType.IGST, 
    ComplianceInputGstType.UGST, 
    ComplianceInputGstType.Composite
  ]),
  taxPeriod: z.string().min(1, "Tax period is required"),
  taxableAmount: z.coerce.number().min(0),
  gstAmount: z.coerce.number().min(0),
  status: z.enum([
    ComplianceInputStatus.compliant,
    ComplianceInputStatus.non_compliant,
    ComplianceInputStatus.pending,
    ComplianceInputStatus.under_review,
  ]).optional(),
  dueDate: z.string().optional(),
  filedDate: z.string().optional(),
  remarks: z.string().optional(),
});

type ComplianceFormValues = z.infer<typeof complianceSchema>;

export default function ComplianceForm() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const { toast } = useToast();
  
  const isNew = !params.id || params.id === "new";
  const complianceId = !isNew ? parseInt(params.id!) : undefined;

  const { data: compliance, isLoading: isFetching } = useGetCompliance(
    complianceId || 0,
    { query: { enabled: !!complianceId, queryKey: getGetComplianceQueryKey(complianceId || 0) } }
  );

  const createMutation = useCreateCompliance();
  const updateMutation = useUpdateCompliance();

  const form = useForm<ComplianceFormValues>({
    resolver: zodResolver(complianceSchema),
    defaultValues: {
      businessName: "",
      gstin: "",
      gstType: ComplianceInputGstType.CGST,
      taxPeriod: "",
      taxableAmount: 0,
      gstAmount: 0,
      status: ComplianceInputStatus.pending,
      dueDate: "",
      filedDate: "",
      remarks: "",
    },
  });

  useEffect(() => {
    if (compliance) {
      form.reset({
        businessName: compliance.businessName,
        gstin: compliance.gstin,
        gstType: compliance.gstType as any,
        taxPeriod: compliance.taxPeriod,
        taxableAmount: compliance.taxableAmount,
        gstAmount: compliance.gstAmount,
        status: compliance.status as any,
        dueDate: compliance.dueDate ? new Date(compliance.dueDate).toISOString().split('T')[0] : "",
        filedDate: compliance.filedDate ? new Date(compliance.filedDate).toISOString().split('T')[0] : "",
        remarks: compliance.remarks || "",
      });
    }
  }, [compliance, form]);

  const onSubmit = (data: ComplianceFormValues) => {
    // Format dates to ISO strings if present
    const payload = {
      ...data,
      dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : undefined,
      filedDate: data.filedDate ? new Date(data.filedDate).toISOString() : undefined,
    };

    if (isNew) {
      createMutation.mutate({ data: payload }, {
        onSuccess: (res) => {
          toast({ title: "Success", description: "Compliance record created." });
          setLocation(`/compliance/${res.id}`);
        },
        onError: (err: any) => {
          toast({ variant: "destructive", title: "Error", description: err.message || "Failed to create record." });
        }
      });
    } else {
      updateMutation.mutate({ id: complianceId!, data: payload }, {
        onSuccess: (res) => {
          toast({ title: "Success", description: "Compliance record updated." });
          setLocation(`/compliance/${res.id}`);
        },
        onError: (err: any) => {
          toast({ variant: "destructive", title: "Error", description: err.message || "Failed to update record." });
        }
      });
    }
  };

  const isSaving = createMutation.isPending || updateMutation.isPending;

  if (!isNew && isFetching) {
    return <div className="p-8 text-center text-muted-foreground">Loading record...</div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/compliance")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {isNew ? "New Compliance Record" : "Edit Compliance Record"}
          </h2>
          <p className="text-muted-foreground">
            {isNew ? "Enter details for a new GST filing record." : "Update existing GST filing details."}
          </p>
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="businessName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Acme Corp" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="gstin"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>GSTIN</FormLabel>
                      <FormControl>
                        <Input placeholder="22AAAAA0000A1Z5" className="font-mono" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="gstType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>GST Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select GST Type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value={ComplianceInputGstType.CGST}>CGST</SelectItem>
                          <SelectItem value={ComplianceInputGstType.SGST}>SGST</SelectItem>
                          <SelectItem value={ComplianceInputGstType.IGST}>IGST</SelectItem>
                          <SelectItem value={ComplianceInputGstType.UGST}>UGST</SelectItem>
                          <SelectItem value={ComplianceInputGstType.Composite}>Composite</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="taxPeriod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tax Period</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. FY23-24 Q1 or April 2024" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="taxableAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Taxable Amount (₹)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="gstAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>GST Amount (₹)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select Status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value={ComplianceInputStatus.compliant}>Compliant</SelectItem>
                          <SelectItem value={ComplianceInputStatus.non_compliant}>Non-Compliant</SelectItem>
                          <SelectItem value={ComplianceInputStatus.pending}>Pending</SelectItem>
                          <SelectItem value={ComplianceInputStatus.under_review}>Under Review</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="filedDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Filed Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="remarks"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Remarks</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Any additional notes or remarks..." 
                        className="resize-none" 
                        {...field} 
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-4">
                <Button type="button" variant="outline" onClick={() => setLocation(isNew ? "/compliance" : `/compliance/${complianceId}`)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Saving..." : (isNew ? "Create Record" : "Save Changes")}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
