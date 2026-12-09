import React, { useState, useEffect } from 'react';

const SPACE_TYPES = [
  "Small Space",
  "Medium Space",
  "Large Space",
  "Extra Large Space",
  "Outdoor Space"
];

export default function App() {
  const [spaces, setSpaces] = useState([{
    id: 1,
    type: "Small Space",
    days: 1,
    hours: 1,
    mics: 0,
    polycom: 0,
    speakers: 0,
    virtualMeeting: false,
    cameras: 0,
    projectors: 0,
    lighting: false,
    stage: false,
    drape: false,
    techs: 0
  }]);

  const [form, setForm] = useState({
    firstName: "",
    email: "",
    phone: "",
    address: "",
    message: ""
  });

  const [totals, setTotals] = useState({
    audio: 0,
    video: 0,
    stream: 0,
    lighting: 0,
    staging: 0,
    labor: 0,
    total: 0
  });

  const handleSpaceChange = (id, field, value) => {
    setSpaces(spaces.map(s => {
      if (s.id !== id) return s;
      let updated = { ...s, [field]: value };

      // Enforce Space Constraints
      if (updated.type === "Small Space") {
        updated.cameras = 0;
        updated.lighting = false;
        updated.stage = false;
        updated.drape = false;
        updated.mics = Math.min(updated.mics, 3);
        updated.polycom = Math.min(updated.polycom, 1);
        updated.speakers = Math.min(updated.speakers, 1);
        updated.projectors = Math.min(updated.projectors, 1);
        updated.techs = Math.min(updated.techs, 1);
      } else {
        updated.virtualMeeting = false;
        updated.polycom = 0;
        updated.mics = Math.max(updated.mics, 1);

        if (updated.type === "Medium Space") {
          updated.speakers = 2;
          updated.stage = false;
          updated.drape = false;
          updated.projectors = Math.min(updated.projectors, 2);
        }
        if (updated.type === "Large Space") {
          updated.speakers = Math.max(2, Math.min(updated.speakers, 4));
          updated.projectors = Math.min(updated.projectors, 2);
        }
        if (updated.type === "Extra Large Space") {
          updated.speakers = 4;
          updated.projectors = Math.min(updated.projectors, 2);
        }
        if (updated.type === "Outdoor Space") {
          updated.speakers = Math.max(updated.speakers, 2);
          updated.projectors = Math.min(updated.projectors, 2);
        }

        // Camera constraints
        updated.cameras = Math.max(0, Math.min(updated.cameras, 3));

        // Tech dependencies
        let minTechs = 1;
        if (updated.cameras > 0) minTechs += 1;
        if (updated.cameras === 3) minTechs += 1;
        updated.techs = Math.max(updated.techs, minTechs);
      }

      // Global lower bounds
      updated.days = Math.max(updated.days, 1);
      updated.hours = Math.max(updated.hours, 1);
      updated.mics = Math.max(updated.mics, 0);
      updated.polycom = Math.max(updated.polycom, 0);
      updated.speakers = Math.max(updated.speakers, 0);
      updated.projectors = Math.max(updated.projectors, 0);
      updated.techs = Math.max(updated.techs, 0);

      return updated;
    }));
  };

  const addSpace = () => {
    const newId = spaces.length ? Math.max(...spaces.map(s => s.id)) + 1 : 1;
    setSpaces([
      ...spaces,
      {
        id: newId,
        type: "Small Space",
        days: 1,
        hours: 1,
        mics: 0,
        polycom: 0,
        speakers: 0,
        virtualMeeting: false,
        cameras: 0,
        projectors: 0,
        lighting: false,
        stage: false,
        drape: false,
        techs: 0
      }
    ]);
  };

  const removeSpace = (id) => {
    if (spaces.length > 1) {
      setSpaces(spaces.filter(s => s.id !== id));
    }
  };

  useEffect(() => {
    let audio = 0, video = 0, stream = 0, lighting = 0, staging = 0, labor = 0;
    spaces.forEach(s => {
      const mult = 1 + (s.days - 1) * 0.5; // Day 1 = 1x, Day 2 = 1.5x, etc.
      audio += ((s.mics * 35) + (s.polycom * 65) + (s.speakers * 50)) * mult;
      video += (s.projectors * 120) * mult;
      if (s.virtualMeeting) stream += 75 * mult;
      stream += (s.cameras * 150) * mult;
      if (s.lighting) lighting += 150 * mult;
      if (s.stage) staging += 250 * mult;
      if (s.drape) staging += 150 * mult;
      labor += (s.hours * s.techs * 85);
    });
    setTotals({
      audio,
      video,
      stream,
      lighting,
      staging,
      labor,
      total: audio + video + stream + lighting + staging + labor
    });
  }, [spaces]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!form.firstName || !form.email) {
      alert("First Name and Email are required.");
      return;
    }

    let body = `New AV Estimate Request\n\nContact Information:\nName: ${form.firstName}\nEmail: ${form.email}\nPhone: ${form.phone || 'N/A'}\nAddress: ${form.address || 'N/A'}\nMessage: ${form.message || 'N/A'}\n\n`;
    body += `--- Event Details ---\n`;
    spaces.forEach((s, i) => {
      body += `\nSpace ${i + 1}: ${s.type}\nDays: ${s.days} | Hours: ${s.hours} | Techs: ${s.techs}\n`;
      body += `Audio: ${s.mics} Mics, ${s.polycom} Polycom, ${s.speakers} Speakers\n`;
      if (s.type === "Small Space") {
        body += `Virtual Meeting: ${s.virtualMeeting ? 'Yes' : 'No'}\n`;
      } else {
        body += `Cameras: ${s.cameras} | Lighting: ${s.lighting ? 'Yes' : 'No'}\n`;
        body += `Stage: ${s.stage ? 'Yes' : 'No'} | Drape: ${s.drape ? 'Yes' : 'No'}\n`;
      }
      body += `Projectors/Screens: ${s.projectors}\n`;
    });

    body += `\n--- Estimated Range ---\nTotal Estimate: $${(totals.total * 0.8).toLocaleString('en-US', { maximumFractionDigits: 0 })} - $${(totals.total * 1.2).toLocaleString('en-US', { maximumFractionDigits: 0 })}\n`;

    window.location.href = `mailto:info@harmonicwaveproductions.com?subject=AV Estimate Request - ${encodeURIComponent(form.firstName)}&body=${encodeURIComponent(body)}`;
  };

  const NumberControl = ({ label, value, min, max, onChange }) => (
    <div className="flex items-center justify-between bg-slate-800/50 p-2 rounded-lg border border-slate-700">
      <span className="text-sm text-slate-300 font-medium">{label}</span>
      <div className="flex items-center space-x-3">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          className="w-8 h-8 flex items-center justify-center bg-slate-700 hover:bg-slate-600 rounded-md text-white font-bold disabled:opacity-40"
          disabled={value <= min}
        >
          -
        </button>
        <span className="w-4 text-center font-bold text-white">{value}</span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          className="w-8 h-8 flex items-center justify-center bg-slate-700 hover:bg-slate-600 rounded-md text-white font-bold disabled:opacity-40"
          disabled={value >= max}
        >
          +
        </button>
      </div>
    </div>
  );

  const ToggleControl = ({ label, checked, onChange }) => (
    <div className="flex items-center justify-between bg-slate-800/50 p-2 rounded-lg border border-slate-700">
      <span className="text-sm text-slate-300 font-medium">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`w-12 h-6 rounded-full transition-colors relative ${checked ? 'bg-teal-500' : 'bg-slate-600'}`}
      >
        <div className={`absolute top-1 bg-white w-4 h-4 rounded-full transition-transform ${checked ? 'left-7' : 'left-1'}`} />
      </button>
    </div>
  );

  return (
    <div className="bg-slate-900 rounded-2xl shadow-2xl p-6 lg:p-8 max-w-6xl mx-auto flex flex-col lg:flex-row gap-8 font-sans text-slate-200 antialiased">
      {/* Left Column: Spaces */}
      <div className="flex-1 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-teal-400">
            Event Spaces
          </h2>
          <button
            type="button"
            onClick={addSpace}
            className="bg-slate-800 hover:bg-slate-700 text-teal-400 border border-teal-500/30 px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
          >
            + Add Space
          </button>
        </div>

        {spaces.map((space, index) => (
          <div key={space.id} className="bg-slate-800 border border-slate-700 rounded-xl p-5 shadow-lg relative">
            {spaces.length > 1 && (
              <button
                type="button"
                onClick={() => removeSpace(space.id)}
                className="absolute top-4 right-4 text-slate-400 hover:text-red-400 font-bold"
              >
                ✕
              </button>
            )}

            <div className="mb-4">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
                Space {index + 1} Type
              </label>
              <select
                className="w-full bg-slate-900 border border-slate-600 text-white rounded-lg p-3 outline-none focus:border-teal-500"
                value={space.type}
                onChange={(e) => handleSpaceChange(space.id, 'type', e.target.value)}
              >
                {SPACE_TYPES.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Days</label>
                <input
                  type="number"
                  min="1"
                  value={space.days}
                  onChange={e => handleSpaceChange(space.id, 'days', parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white outline-none focus:border-teal-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Hours per Day</label>
                <input
                  type="number"
                  min="1"
                  value={space.hours}
                  onChange={e => handleSpaceChange(space.id, 'hours', parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-900 border border-slate-600 rounded-lg p-2 text-white outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <h4 className="text-sm font-bold text-teal-400 border-b border-slate-700 pb-1">
                  Audio & Visual
                </h4>
                <NumberControl
                  label="Microphones"
                  value={space.mics}
                  min={space.type !== "Small Space" ? 1 : 0}
                  max={space.type === "Small Space" ? 3 : 20}
                  onChange={v => handleSpaceChange(space.id, 'mics', v)}
                />
                {space.type === "Small Space" && (
                  <NumberControl
                    label="Polycom"
                    value={space.polycom}
                    min={0}
                    max={1}
                    onChange={v => handleSpaceChange(space.id, 'polycom', v)}
                  />
                )}
                <NumberControl
                  label="Speakers"
                  value={space.speakers}
                  min={
                    space.type === "Small Space"
                      ? 0
                      : space.type === "Medium Space" || space.type === "Large Space" || space.type === "Outdoor Space"
                      ? 2
                      : 4
                  }
                  max={
                    space.type === "Small Space"
                      ? 1
                      : space.type === "Medium Space"
                      ? 2
                      : space.type === "Large Space" || space.type === "Extra Large Space"
                      ? 4
                      : 20
                  }
                  onChange={v => handleSpaceChange(space.id, 'speakers', v)}
                />
                <NumberControl
                  label="Screens/Projectors"
                  value={space.projectors}
                  min={0}
                  max={space.type === "Small Space" ? 1 : 2}
                  onChange={v => handleSpaceChange(space.id, 'projectors', v)}
                />
              </div>

              <div className="space-y-3">
                <h4 className="text-sm font-bold text-teal-400 border-b border-slate-700 pb-1">
                  Production
                </h4>
                {space.type === "Small Space" ? (
                  <ToggleControl
                    label="Virtual Meeting"
                    checked={space.virtualMeeting}
                    onChange={v => handleSpaceChange(space.id, 'virtualMeeting', v)}
                  />
                ) : (
                  <>
                    <NumberControl
                      label="Cameras (Stream/Rec)"
                      value={space.cameras}
                      min={0}
                      max={3}
                      onChange={v => handleSpaceChange(space.id, 'cameras', v)}
                    />
                    <ToggleControl
                      label="Lighting"
                      checked={space.lighting}
                      onChange={v => handleSpaceChange(space.id, 'lighting', v)}
                    />
                  </>
                )}

                {(space.type.includes("Large") || space.type === "Outdoor Space") && (
                  <>
                    <ToggleControl
                      label="Stage"
                      checked={space.stage}
                      onChange={v => handleSpaceChange(space.id, 'stage', v)}
                    />
                    <ToggleControl
                      label="Pipe/Drape"
                      checked={space.drape}
                      onChange={v => handleSpaceChange(space.id, 'drape', v)}
                    />
                  </>
                )}

                <div className="mt-4 pt-2">
                  <NumberControl
                    label="Technicians"
                    value={space.techs}
                    min={
                      space.type === "Small Space"
                        ? 0
                        : 1 + (space.cameras > 0 ? 1 : 0) + (space.cameras === 3 ? 1 : 0)
                    }
                    max={space.type === "Small Space" ? 1 : 10}
                    onChange={v => handleSpaceChange(space.id, 'techs', v)}
                  />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Right Column: Estimate & Form */}
      <div className="w-full lg:w-96 flex flex-col gap-6">
        <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-lg sticky top-6">
          <h3 className="text-xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-teal-400">
            Estimate Range
          </h3>

          <div className="space-y-3 text-sm text-slate-300 mb-6">
            <div className="flex justify-between">
              <span>Audio Equipment</span>
              <span>${(totals.audio * 0.8).toFixed(0)} - ${(totals.audio * 1.2).toFixed(0)}</span>
            </div>
            <div className="flex justify-between">
              <span>Video/Projectors</span>
              <span>${(totals.video * 0.8).toFixed(0)} - ${(totals.video * 1.2).toFixed(0)}</span>
            </div>
            {totals.stream > 0 && (
              <div className="flex justify-between">
                <span>Stream/Recording</span>
                <span>${(totals.stream * 0.8).toFixed(0)} - ${(totals.stream * 1.2).toFixed(0)}</span>
              </div>
            )}
            {totals.lighting > 0 && (
              <div className="flex justify-between">
                <span>Lighting</span>
                <span>${(totals.lighting * 0.8).toFixed(0)} - ${(totals.lighting * 1.2).toFixed(0)}</span>
              </div>
            )}
            {totals.staging > 0 && (
              <div className="flex justify-between">
                <span>Stage/Drape</span>
                <span>${(totals.staging * 0.8).toFixed(0)} - ${(totals.staging * 1.2).toFixed(0)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Labor</span>
              <span>${(totals.labor * 0.8).toFixed(0)} - ${(totals.labor * 1.2).toFixed(0)}</span>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-600 flex justify-between font-bold text-lg text-white">
              <span>Total</span>
              <span className="text-teal-400">
                ${(totals.total * 0.8).toLocaleString('en-US', { maximumFractionDigits: 0 })} - $
                {(totals.total * 1.2).toLocaleString('en-US', { maximumFractionDigits: 0 })}
              </span>
            </div>
          </div>

          <form onSubmit={handleSend} className="space-y-3">
            <input
              required
              type="text"
              placeholder="First Name *"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-sm text-white outline-none focus:border-teal-500"
              value={form.firstName}
              onChange={e => setForm({ ...form, firstName: e.target.value })}
            />
            <input
              required
              type="email"
              placeholder="Email Address *"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-sm text-white outline-none focus:border-teal-500"
              value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })}
            />
            <input
              type="tel"
              placeholder="Phone Number (Optional)"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-sm text-white outline-none focus:border-teal-500"
              value={form.phone}
              onChange={e => setForm({ ...form, phone: e.target.value })}
            />
            <input
              type="text"
              placeholder="Venue/Address (Optional)"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-sm text-white outline-none focus:border-teal-500"
              value={form.address}
              onChange={e => setForm({ ...form, address: e.target.value })}
            />
            <textarea
              placeholder="Additional Comments (Optional)"
              className="w-full bg-slate-900 border border-slate-600 rounded-lg p-3 text-sm text-white outline-none focus:border-teal-500 h-20 resize-none"
              value={form.message}
              onChange={e => setForm({ ...form, message: e.target.value })}
            />

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-600 to-teal-500 hover:from-blue-500 hover:to-teal-400 text-white font-bold py-3 rounded-lg shadow-lg transition-all transform hover:scale-[1.02]"
            >
              Send Estimate Request
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
