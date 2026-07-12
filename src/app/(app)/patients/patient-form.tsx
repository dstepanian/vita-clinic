import { BLOOD_TYPES } from "@/lib/labels";
import { toDateInput } from "@/lib/format";
import type { Patient } from "@prisma/client";

/** Shared fields for create & edit patient forms (server-rendered). */
export function PatientFields({ patient }: { patient?: Patient }) {
  return (
    <div className="grid md:grid-cols-2 gap-4">
      <div>
        <label htmlFor="lastName">Ազգանուն *</label>
        <input
          id="lastName"
          name="lastName"
          required
          defaultValue={patient?.lastName}
          className="w-full"
        />
      </div>
      <div>
        <label htmlFor="firstName">Անուն *</label>
        <input
          id="firstName"
          name="firstName"
          required
          defaultValue={patient?.firstName}
          className="w-full"
        />
      </div>
      <div>
        <label htmlFor="middleName">Հայրանուն</label>
        <input
          id="middleName"
          name="middleName"
          defaultValue={patient?.middleName ?? ""}
          className="w-full"
        />
      </div>
      <div>
        <label htmlFor="dob">Ծննդյան ամսաթիվ *</label>
        <input
          id="dob"
          name="dob"
          type="date"
          required
          defaultValue={patient ? toDateInput(patient.dob) : ""}
          className="w-full"
        />
      </div>
      <div>
        <label htmlFor="gender">Սեռ *</label>
        <select
          id="gender"
          name="gender"
          required
          defaultValue={patient?.gender ?? ""}
          className="w-full"
        >
          <option value="" disabled>
            Ընտրել...
          </option>
          <option value="MALE">Արական</option>
          <option value="FEMALE">Իգական</option>
        </select>
      </div>
      <div>
        <label htmlFor="phone">Հեռախոս</label>
        <input
          id="phone"
          name="phone"
          defaultValue={patient?.phone ?? ""}
          placeholder="+374 __ ______"
          className="w-full"
        />
      </div>
      <div>
        <label htmlFor="email">Էլ. փոստ</label>
        <input
          id="email"
          name="email"
          type="email"
          defaultValue={patient?.email ?? ""}
          className="w-full"
        />
      </div>
      <div>
        <label htmlFor="documentId">Անձնագիր / ID</label>
        <input
          id="documentId"
          name="documentId"
          defaultValue={patient?.documentId ?? ""}
          className="w-full"
        />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="address">Հասցե</label>
        <input
          id="address"
          name="address"
          defaultValue={patient?.address ?? ""}
          className="w-full"
        />
      </div>
      <div>
        <label htmlFor="bloodType">Արյան խումբ</label>
        <select
          id="bloodType"
          name="bloodType"
          defaultValue={patient?.bloodType ?? ""}
          className="w-full"
        >
          <option value="">Անհայտ</option>
          {BLOOD_TYPES.map((bt) => (
            <option key={bt} value={bt}>
              {bt}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="allergies">Ալերգիաներ</label>
        <input
          id="allergies"
          name="allergies"
          defaultValue={patient?.allergies ?? ""}
          className="w-full"
        />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="chronic">Քրոնիկ հիվանդություններ</label>
        <input
          id="chronic"
          name="chronic"
          defaultValue={patient?.chronic ?? ""}
          className="w-full"
        />
      </div>
      <div className="md:col-span-2">
        <label htmlFor="notes">Նշումներ</label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          defaultValue={patient?.notes ?? ""}
          className="w-full"
        />
      </div>
    </div>
  );
}
