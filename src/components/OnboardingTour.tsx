"use client";

import { useState, useEffect } from "react";

const TOUR_STEPS = [
  { target: "h1", title: "Bienvenido a Parcela SSCC", text: "Este es tu panel de administración. Aquí puedes gestionar reservas, familias, multas y más." },
  { target: "[href='/admin/reservas']", title: "Reservas", text: "Gestiona todas las reservas: confirma pagos, cancela o ve detalles." },
  { target: "[href='/admin/familias']", title: "Familias", text: "Administra los núcleos familiares, agrega integrantes y vincula cuentas." },
  { target: "[href='/admin/multas']", title: "Multas", text: "Emite y gestiona multas por incumplimiento de reglas." },
  { target: "[href='/admin/configuracion']", title: "Configuración", text: "Configura Gmail, datos bancarios y motivos de multa." },
];

export function OnboardingTour() {
  const [step, setStep] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem("onboarding_seen");
    if (!seen) {
      setVisible(true);
    }
  }, []);

  const next = () => {
    if (step < TOUR_STEPS.length - 1) {
      setStep(step + 1);
    } else {
      setVisible(false);
      localStorage.setItem("onboarding_seen", "true");
    }
  };

  const skip = () => {
    setVisible(false);
    localStorage.setItem("onboarding_seen", "true");
  };

  if (!visible) return null;

  const current = TOUR_STEPS[step];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="max-w-md rounded-2xl bg-white p-6 shadow-2xl mx-4">
        <div className="mb-4 flex items-center justify-between">
          <span className="text-xs font-semibold text-[#2C5F8A] uppercase tracking-wide">
            Paso {step + 1} de {TOUR_STEPS.length}
          </span>
          <button onClick={skip} className="text-xs text-gray-400 hover:text-gray-600">
            Saltar tour
          </button>
        </div>
        <h3 className="text-lg font-bold text-[#1A3A5C] mb-2">{current.title}</h3>
        <p className="text-sm text-gray-600 mb-6">{current.text}</p>
        <div className="flex justify-between items-center">
          <div className="flex gap-1">
            {TOUR_STEPS.map((_, i) => (
              <span key={i} className={`h-2 w-2 rounded-full ${i === step ? "bg-[#2C5F8A]" : "bg-gray-200"}`} />
            ))}
          </div>
          <button onClick={next} className="btn-primary text-sm">
            {step < TOUR_STEPS.length - 1 ? "Siguiente" : "¡Listo!"}
          </button>
        </div>
      </div>
    </div>
  );
}