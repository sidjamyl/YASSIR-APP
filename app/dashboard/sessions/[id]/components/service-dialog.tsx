"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ServiceDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (services: ServiceData) => Promise<void>;
  employeeName: string;
  initialServices?: Partial<ServiceData>;
  mode?: "create" | "edit";
}

export interface ServiceData {
  hebergement: boolean;
  hebergement_montant_ht: number | null;
  hebergement_montant: number | null;
  transport: boolean;
  transport_montant_ht: number | null;
  transport_montant: number | null;
  restauration: boolean;
  restauration_montant_ht: number | null;
  restauration_montant: number | null;
}

type ServiceType = "hebergement" | "transport" | "restauration";
type ServiceAmountKey = `${ServiceType}_montant`;
type ServiceAmountHtKey = `${ServiceType}_montant_ht`;

const EMPTY_SERVICES: ServiceData = {
  hebergement: false,
  hebergement_montant_ht: null,
  hebergement_montant: null,
  transport: false,
  transport_montant_ht: null,
  transport_montant: null,
  restauration: false,
  restauration_montant_ht: null,
  restauration_montant: null,
};

export default function ServiceDialog({
  open,
  onOpenChange,
  onConfirm,
  employeeName,
  initialServices,
  mode = "create",
}: ServiceDialogProps) {
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState<ServiceData>(EMPTY_SERVICES);

  useEffect(() => {
    if (!open) {
      return;
    }

    if (initialServices) {
      setServices({
        hebergement: initialServices.hebergement ?? false,
        hebergement_montant_ht: initialServices.hebergement_montant_ht ?? null,
        hebergement_montant: initialServices.hebergement_montant ?? null,
        transport: initialServices.transport ?? false,
        transport_montant_ht: initialServices.transport_montant_ht ?? null,
        transport_montant: initialServices.transport_montant ?? null,
        restauration: initialServices.restauration ?? false,
        restauration_montant_ht: initialServices.restauration_montant_ht ?? null,
        restauration_montant: initialServices.restauration_montant ?? null,
      });
      return;
    }

    setServices(EMPTY_SERVICES);
  }, [open, initialServices]);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await onConfirm(services);
      if (mode !== "edit") {
        setServices(EMPTY_SERVICES);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleServiceToggle = (serviceType: ServiceType, checked: boolean) => {
    const amountHtKey = `${serviceType}_montant_ht` as ServiceAmountHtKey;
    const amountTtcKey = `${serviceType}_montant` as ServiceAmountKey;

    setServices((previous) => ({
      ...previous,
      [serviceType]: checked,
      [amountHtKey]: checked ? previous[amountHtKey] : null,
      [amountTtcKey]: checked ? previous[amountTtcKey] : null,
    }));
  };

  const handleMontantChange = (
    serviceType: ServiceType,
    amountType: "ht" | "ttc",
    value: string
  ) => {
    const amount = value === "" ? null : Number(value);
    const amountKey = (amountType === "ht"
      ? `${serviceType}_montant_ht`
      : `${serviceType}_montant`) as ServiceAmountHtKey | ServiceAmountKey;

    setServices((previous) => ({
      ...previous,
      [amountKey]: Number.isNaN(amount) ? null : amount,
    }));
  };

  const renderAmountFields = (serviceType: ServiceType, label: string) => {
    const amountHtKey = `${serviceType}_montant_ht` as ServiceAmountHtKey;
    const amountTtcKey = `${serviceType}_montant` as ServiceAmountKey;
    const amountHt = services[amountHtKey];
    const amountTtc = services[amountTtcKey];

    return (
      <div className="ml-6 grid gap-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor={`${serviceType}-montant-ht`} className="text-sm text-muted-foreground">
              Montant HT (DZD)
            </Label>
            <Input
              id={`${serviceType}-montant-ht`}
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={amountHt ?? ""}
              onChange={(event) => handleMontantChange(serviceType, "ht", event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor={`${serviceType}-montant-ttc`} className="text-sm text-muted-foreground">
              Montant TTC (DZD)
            </Label>
            <Input
              id={`${serviceType}-montant-ttc`}
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={amountTtc ?? ""}
              onChange={(event) => handleMontantChange(serviceType, "ttc", event.target.value)}
            />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {label}: les montants HT et TTC sont saisis et conserves separement.
        </p>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "edit" ? "Modifier les services" : "Services"} pour {employeeName}
          </DialogTitle>
          <DialogDescription>
            {mode === "edit" ? "Modifiez" : "Definissez"} les services logistiques et leurs
            couts HT/TTC pour cet employe.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          <div className="grid gap-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="hebergement"
                checked={services.hebergement}
                onCheckedChange={(checked) => handleServiceToggle("hebergement", checked as boolean)}
              />
              <Label htmlFor="hebergement" className="cursor-pointer font-semibold">
                Hebergement
              </Label>
            </div>
            {services.hebergement ? renderAmountFields("hebergement", "Hebergement") : null}
          </div>

          <div className="grid gap-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="transport"
                checked={services.transport}
                onCheckedChange={(checked) => handleServiceToggle("transport", checked as boolean)}
              />
              <Label htmlFor="transport" className="cursor-pointer font-semibold">
                Transport
              </Label>
            </div>
            {services.transport ? renderAmountFields("transport", "Transport") : null}
          </div>

          <div className="grid gap-2">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="restauration"
                checked={services.restauration}
                onCheckedChange={(checked) => handleServiceToggle("restauration", checked as boolean)}
              />
              <Label htmlFor="restauration" className="cursor-pointer font-semibold">
                Restauration
              </Label>
            </div>
            {services.restauration ? renderAmountFields("restauration", "Restauration") : null}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Confirmer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
