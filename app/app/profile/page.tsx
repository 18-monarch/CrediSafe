"use client";

import { FormEvent, useEffect, useState } from "react";
import { CarFront, CheckCircle2, Save, UserRound } from "lucide-react";
import { useMvp } from "@/components/mvp/MvpProvider";
import { LoadingState, PageHeader } from "@/components/mvp/UI";

export default function ProfilePage() {
  const { snapshot, ready, busy, addVehicle, updateProfile } = useMvp();
  const [fullName, setFullName] = useState("");
  const [city, setCity] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [makeModel, setMakeModel] = useState("");
  const [vehicleType, setVehicleType] = useState<"car" | "bike" | "scooter" | "other">("car");

  useEffect(() => {
    setFullName(snapshot.profile.fullName);
    setCity(snapshot.profile.city);
  }, [snapshot.profile.fullName, snapshot.profile.city]);

  if (!ready) return <LoadingState />;

  async function saveProfile(event: FormEvent) {
    event.preventDefault();
    await updateProfile({ fullName, city }).catch(() => undefined);
  }

  async function saveVehicle(event: FormEvent) {
    event.preventDefault();
    await addVehicle({ registrationNumber, makeModel, vehicleType, isPrimary: true }).catch(() => undefined);
    setRegistrationNumber("");
    setMakeModel("");
  }

  return (
    <>
      <PageHeader
        eyebrow="Driver and vehicle"
        title="Your account details."
        description="Manage the profile and vehicle details you have actually provided. Saving a registration number does not verify vehicle ownership or registration with an official database."
      />

      <div className="mvp-profile-grid">
        <form className="mvp-panel mvp-form" onSubmit={saveProfile}>
          <div className="mvp-panel-title"><div><span>Driver profile</span><h3>Personal details</h3></div><UserRound size={22} /></div>
          <label><span>Full name</span><input value={fullName} onChange={(event) => setFullName(event.target.value)} minLength={2} required /></label>
          <label><span>City / community</span><input value={city} onChange={(event) => setCity(event.target.value)} minLength={2} required /></label>
          <button className="mvp-button primary" disabled={busy}><Save size={17} /> Save profile</button>
        </form>

        <form className="mvp-panel mvp-form" onSubmit={saveVehicle}>
          <div className="mvp-panel-title"><div><span>Vehicle details</span><h3>Add a vehicle</h3></div><CarFront size={22} /></div>
          <label><span>Registration number</span><input value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} placeholder="Enter the actual registration number" minLength={4} required /></label>
          <label><span>Make and model</span><input value={makeModel} onChange={(event) => setMakeModel(event.target.value)} placeholder="Enter the actual make and model" minLength={2} required /></label>
          <label><span>Vehicle type</span><select value={vehicleType} onChange={(event) => setVehicleType(event.target.value as typeof vehicleType)}><option value="car">Car</option><option value="bike">Bike</option><option value="scooter">Scooter</option><option value="other">Other</option></select></label>
          <button className="mvp-button primary" disabled={busy}><CarFront size={17} /> Save vehicle</button>
          <small className="mvp-form-note">Vehicle details remain pending until an official verification integration is available.</small>
        </form>
      </div>

      <section className="mvp-panel mvp-vehicles-panel">
        <div className="mvp-section-heading"><div><span>Saved vehicles</span><h2>{snapshot.vehicles.length} vehicle{snapshot.vehicles.length === 1 ? "" : "s"}</h2></div></div>
        {snapshot.vehicles.length === 0 ? (
          <p className="mvp-muted">No vehicle details have been saved to this account.</p>
        ) : (
          <div className="mvp-vehicle-list">
            {snapshot.vehicles.map((vehicle) => (
              <div key={vehicle.id}>
                <CarFront size={22} />
                <div><strong>{vehicle.makeModel}</strong><span>{vehicle.registrationNumber} · {vehicle.vehicleType}</span></div>
                <span className="mvp-verification">
                  <CheckCircle2 size={15} />
                  {vehicle.verificationStatus === "verified"
                    ? "officially verified"
                    : vehicle.verificationStatus === "video_matched"
                      ? "plate matched in video"
                      : "pending verification"}
                </span>
                {vehicle.isPrimary && <b>Primary</b>}
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
