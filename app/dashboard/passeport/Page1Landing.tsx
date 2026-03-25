import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { BrandLogo } from "@/components/branding/brand-logo"
import { branding } from "@/lib/branding"

export default function Page1Landing() {
  return (
    <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-white to-[var(--brand-surface)] p-2 sm:p-4">
      <Card className="w-full max-w-md lg:max-w-lg xl:max-w-xl border-2 border-[var(--brand-primary)] shadow-xl bg-gradient-to-b from-white to-[var(--brand-surface)]">
        <CardContent className="p-4 sm:p-6 lg:p-8 text-center space-y-3 sm:space-y-4">
          <div className="border-2 border-[var(--brand-primary)] rounded-lg p-3 sm:p-4 bg-[var(--brand-primary)] text-white">
            <div className="text-xs sm:text-sm font-semibold tracking-wider mb-1">REPUBLIQUE ALGERIENNE</div>
            <div className="text-xs sm:text-sm opacity-90">{branding.companyName.toUpperCase()}</div>
          </div>

          <div className="flex justify-center">
            <div className="p-3 sm:p-4 bg-white rounded-full shadow-lg border-4 border-[var(--brand-secondary)]">
              <BrandLogo
                width={80}
                height={40}
                className="object-contain sm:w-[100px] sm:h-[50px] lg:w-[120px] lg:h-[60px]"
              />
            </div>
          </div>

          <Separator className="bg-[var(--brand-primary)]" />

          <div className="space-y-2 sm:space-y-3">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-wider text-[var(--brand-primary)] uppercase">
              Passeport de
            </h1>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-widest text-[var(--brand-secondary)] uppercase">
              Competences
            </h1>
            <Badge
              variant="outline"
              className="border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold px-3 py-1 text-xs sm:text-sm"
            >
              Document Officiel
            </Badge>
          </div>

          <Separator className="bg-[var(--brand-primary)]" />

          <div className="space-y-3 sm:space-y-4 text-slate-700">
            <p className="italic text-sm sm:text-base lg:text-lg font-medium text-[var(--brand-primary)]">
              "Votre parcours, vos competences, votre avenir"
            </p>
            <div className="text-xs sm:text-sm leading-relaxed bg-[var(--brand-surface-alt)] p-3 sm:p-4 rounded border-l-4 border-[var(--brand-secondary)]">
              Ce document officiel atteste du parcours professionnel et des competences acquises au sein de {branding.companyName}.
            </div>
          </div>

          <div className="text-xs sm:text-sm text-slate-500 font-mono">
            N° {new Date().getFullYear()}-{Math.random().toString(36).slice(2, 6).toUpperCase()}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
