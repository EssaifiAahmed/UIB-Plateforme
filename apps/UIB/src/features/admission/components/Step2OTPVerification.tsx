import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { step2Schema, Step2Data } from "../schemas/admissionSchemas";
import { useAdmissionStore } from "../store/useAdmissionStore";

export const Step2OTPVerification: React.FC = () => {
  const { nextStep, prevStep } = useAdmissionStore();
  const { register, handleSubmit, formState: { errors } } = useForm<Step2Data>({
    resolver: zodResolver(step2Schema),
  });

  const onSubmit = (data: Step2Data) => {
    console.log("Verify OTP:", data);
    nextStep();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-center">
      <h2 className="text-xl font-semibold mb-4 text-left">Étape 2 : Vérification OTP</h2>
      <p className="text-sm text-muted-foreground mb-6">
        Saisissez le code à 6 chiffres envoyé à votre adresse email. Si le message n'apparaît pas, vérifiez le dossier spam ou courrier indésirable.
      </p>
      <div className="flex justify-center">
        <input 
          {...register("otp")} 
          className="w-48 text-center text-2xl tracking-widest p-2 border-b-2 border-primary outline-none"
          maxLength={6}
          placeholder="000000"
        />
      </div>
      {errors.otp && <p className="text-red-500 text-xs mt-1">{errors.otp.message}</p>}
      
      <div className="flex gap-4 mt-10">
        <button type="button" onClick={prevStep} className="flex-1 border py-2 rounded">
          Retour
        </button>
        <button type="submit" className="flex-1 bg-primary text-white py-2 rounded">
          Vérifier
        </button>
      </div>
    </form>
  );
};
