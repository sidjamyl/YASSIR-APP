"use client";

import { useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { exportsApi } from "@/lib/api-utils";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const MIN_YEAR = 2000;
const MAX_YEAR = 2100;

export default function TrainingRegisterExportButton() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    const parsedYear = Number(year);

    if (!Number.isInteger(parsedYear) || parsedYear < MIN_YEAR || parsedYear > MAX_YEAR) {
      toast.error("Veuillez saisir une annee valide.");
      return;
    }

    setIsDownloading(true);

    try {
      const { blob, filename } = await exportsApi.downloadTrainingRegister(parsedYear);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.style.display = "none";
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success(`Export ${parsedYear} genere avec succes.`);
      setIsDialogOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Le telechargement de l'export a echoue."
      );
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <>
      <Button
        variant="outline"
        className="w-full justify-start gap-2"
        onClick={() => setIsDialogOpen(true)}
      >
        <FileSpreadsheet className="w-4 h-4" />
        Exporter les donnees
      </Button>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Exporter le registre formation</DialogTitle>
            <DialogDescription>
              Choisissez l&apos;annee du registre a generer au format Excel.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="training-register-year">Annee</Label>
            <Input
              id="training-register-year"
              type="number"
              min={MIN_YEAR}
              max={MAX_YEAR}
              value={year}
              onChange={(event) => setYear(event.target.value)}
              disabled={isDownloading}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsDialogOpen(false)}
              disabled={isDownloading}
            >
              Annuler
            </Button>
            <Button type="button" onClick={handleDownload} disabled={isDownloading}>
              {isDownloading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              Generer le fichier
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
