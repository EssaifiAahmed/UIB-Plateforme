import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { step1Schema, Step1Data } from "../schemas/admissionSchemas";
import { useAdmissionStore } from "../store/useAdmissionStore";

export const Step1LeadCapture: React.FC = () => {
  const { updateFormData, nextStep, formData } = useAdmissionStore();
  const { register, handleSubmit, formState: { errors } } = useForm<Step1Data>({
    resolver: zodResolver(step1Schema),
    defaultValues: formData as Step1Data,
  });

  const onSubmit = (data: Step1Data) => {
    updateFormData(data);
    // Ici on appellerait l'API pour créer le lead
    console.log("Submit Step 1:", data);
    nextStep();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <h2 className="text-xl font-semibold mb-4">Étape 1 : Création du compte</h2>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Nom</label>
          <input {...register("nom")} className="w-full p-2 border rounded" />
          {errors.nom && <p className="text-red-500 text-xs mt-1">{errors.nom.message}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Prénom</label>
          <input {...register("prenom")} className="w-full p-2 border rounded" />
          {errors.prenom && <p className="text-red-500 text-xs mt-1">{errors.prenom.message}</p>}
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Email</label>
        <input {...register("email")} className="w-full p-2 border rounded" />
        {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Mot de passe</label>
        <input type="password" {...register("password")} className="w-full p-2 border rounded" />
        {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
      </div>
      <button type="submit" className="w-full bg-primary text-white py-2 rounded mt-4">
        Suivant
      </button>
    </form>
  );
};
