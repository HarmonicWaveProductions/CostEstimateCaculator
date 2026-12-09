import React, { useState, useEffect } from 'react';
import { 
    Plus, Minus, Trash2, Calculator, Settings, 
    Monitor, Mic, Video, Lightbulb, Users, CheckSquare, Square,
    Mail, Send, AlertCircle
} from 'lucide-react';

// --- Configuration & Pricing Logic ---
// Placeholder pricing ranges (Low - High) to generate realistic estimates
const PRICES = {
    audio: {
        mic: { l: 30, h: 50 },
        polycom: { l: 75, h: 150 },
        speaker: { l: 40, h: 80 }
    },
    streaming: {
        webcam: { l: 20, h: 40 },
        camera: { l: 150, h: 300 },
        videoBoard: { l: 200, h: 400 },
        internet: { l: 50, h: 100 },
        graphics: { l: 100, h: 250 }
    },
    video: {
        screen: { l: 150, h: 300 }
    },
    lighting: {
        package: { l: 150, h: 320 }
    },
    stage: {
        stage: { l: 250, h: 500 },
        drape: { l: 150, h: 350 }
    },
    labor: {
        techPerHour: { l: 65, h: 95 }
    }
};

const SPACE_TYPES = {
    small: { name: 'Small Space', desc: '150-400 sq ft, 8-20 people' },
    medium: { name: 'Medium Space', desc: '400-1,000 sq ft, 20-100 people' },
    large: { name: 'Large Space', desc: '1,000-3,000 sq ft, 100-300 people' },
    xl: { name: 'Extra Large Space', desc: '3,000-10,000 sq ft, 300-1,000 people' },
    outdoor: { name: 'Outdoor Space', desc: 'Flexible capacity' }
};

// Helper to generate unique IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

// Calculate the multi-day equipment multiplier (Day 1 = 1x, Day 2 = 1.5x, Day 3 = 2.0x, etc.)
const getDayMultiplier = (days) => {
    if (days <= 1) return 1;
    return 1 + ((days - 1) * 0.5);
};

export default function AVCalculator() {
    // --- State ---
    const [spaces, setSpaces] = useState([]);
    const [contact, setContact] = useState({
        firstName: '',
        email: '',
        phone: '',
        address: '',
        message: ''
    });
    const [submitError, setSubmitError] = useState('');

    // Initialize with one space
    useEffect(() => {
        addSpace();
    }, []);

    // --- Actions ---
    const addSpace = () => {
        setSpaces([...spaces, {
            id: generateId(),
            type: 'small',
            days: 1,
            hoursPerDay: [8],
            sections: {
                audio: false,
                liveStream: false,
                video: false,
                lighting: false,
                stage: false,
                drape: false
            },
            equipment: {
                mics: 0,
                polycom: 0,
                speakers: 0,
                webcam: false,
                cameras: 0,
                screens: 0
            }
        }]);
    };

    const removeSpace = (id) => {
        setSpaces(spaces.filter(s => s.id !== id));
    };

    const updateSpace = (id, field, value) => {
        setSpaces(spaces.map(space => {
            if (space.id === id) {
                let updatedSpace = { ...space, [field]: value };
                
                // Handle Days change to update hoursPerDay array
                if (field === 'days') {
                    const newDays = Math.max(1, value);
                    const newHours = [...space.hoursPerDay];
                    while (newHours.length < newDays) newHours.push(8);
                    newHours.length = newDays;
                    updatedSpace.days = newDays;
                    updatedSpace.hoursPerDay = newHours;
                }
                
                // Enforce constraints if type or sections change
                if (field === 'type' || field === 'sections') {
                    updatedSpace = enforceConstraints(updatedSpace);
                }

                return updatedSpace;
            }
            return space;
        }));
    };

    const updateEquipment = (spaceId, equipField, value) => {
        setSpaces(spaces.map(space => {
            if (space.id === spaceId) {
                let newEq = { ...space.equipment, [equipField]: value };
                let updatedSpace = { ...space, equipment: newEq };
                updatedSpace = enforceConstraints(updatedSpace);
                return updatedSpace;
            }
            return space;
        }));
    };

    const updateSection = (spaceId, sectionName, isActive) => {
        setSpaces(spaces.map(space => {
            if (space.id === spaceId) {
                let updatedSpace = { 
                    ...space, 
                    sections: { ...space.sections, [sectionName]: isActive } 
                };
                updatedSpace = enforceConstraints(updatedSpace);
                return updatedSpace;
            }
            return space;
        }));
    };

    const updateHours = (spaceId, dayIndex, hours) => {
        setSpaces(spaces.map(space => {
            if (space.id === spaceId) {
                const newHours = [...space.hoursPerDay];
                newHours[dayIndex] = Math.max(1, hours);
                return { ...space, hoursPerDay: newHours };
            }
            return space;
        }));
    };

    // --- Constraints Logic ---
    const enforceConstraints = (space) => {
        let eq = { ...space.equipment };
        const { type, sections } = space;

        // Reset values if section is turned off
        if (!sections.audio) { eq.mics = 0; eq.polycom = 0; eq.speakers = 0; }
        if (!sections.liveStream) { eq.webcam = false; eq.cameras = 0; }
        if (!sections.video) { eq.screens = 0; }

        // Apply specific type constraints
        if (sections.audio) {
            switch(type) {
                case 'small':
                    eq.mics = Math.min(3, eq.mics);
                    eq.polycom = Math.min(1, eq.polycom);
                    eq.speakers = Math.min(1, eq.speakers);
                    break;
                case 'medium':
                    eq.mics = Math.max(1, eq.mics);
                    eq.speakers = 2; // Fixed
                    eq.polycom = 0;
                    break;
                case 'large':
                    eq.mics = Math.max(1, eq.mics);
                    eq.speakers = Math.max(2, Math.min(4, eq.speakers));
                    eq.polycom = 0;
                    break;
                case 'xl':
                    eq.mics = Math.max(1, eq.mics);
                    eq.speakers = Math.max(4, eq.speakers);
                    eq.polycom = 0;
                    break;
                case 'outdoor':
                    eq.mics = Math.max(1, eq.mics);
                    eq.speakers = Math.max(2, eq.speakers);
                    eq.polycom = 0;
                    break;
            }
        }

        if (sections.liveStream) {
            switch(type) {
                case 'small':
                    eq.cameras = 0;
                    eq.webcam = false;
                    break;
                default:
                    eq.cameras = Math.min(3, Math.max(1, eq.cameras));
                    eq.webcam = false;
                    break;
            }
        }

        if (sections.video) {
            eq.screens = type === 'small' ? Math.min(1, Math.max(1, eq.screens)) : Math.min(2, Math.max(1, eq.screens));
        }

        return { ...space, equipment: eq };
    };

    const calculateTechs = (space) => {
        if (space.type === 'small') return 1;
        
        let techs = 1;
        if (space.sections.liveStream && space.equipment.cameras > 0) {
            techs += 1;
        }
        if (space.equipment.cameras >= 3) {
            techs += 1;
        }
        return techs;
    };

    // --- Calculation Engine ---
    const getEstimates = () => {
        let totals = {
            audio: { l: 0, h: 0 },
            streaming: { l: 0, h: 0 },
            video: { l: 0, h: 0 },
            lighting: { l: 0, h: 0 },
            stage: { l: 0, h: 0 },
            labor: { l: 0, h: 0 }
        };

        let summary = {
            totalDays: 0,
            totalHours: 0,
            totalTechs: 0,
            spaceCounts: {}
        };

        spaces.forEach(space => {
            const eq = space.equipment;
            const mult = getDayMultiplier(space.days);
            const techs = calculateTechs(space);
            const totalHours = space.hoursPerDay.reduce((a, b) => a + b, 0);

            // Tally summary stats
            summary.totalDays = Math.max(summary.totalDays, space.days);
            summary.totalHours += totalHours;
            summary.totalTechs += techs;
            summary.spaceCounts[space.type] = (summary.spaceCounts[space.type] || 0) + 1;

            // Audio
            if (space.sections.audio) {
                totals.audio.l += (eq.mics * PRICES.audio.mic.l + eq.polycom * PRICES.audio.polycom.l + eq.speakers * PRICES.audio.speaker.l) * mult;
                totals.audio.h += (eq.mics * PRICES.audio.mic.h + eq.polycom * PRICES.audio.polycom.h + eq.speakers * PRICES.audio.speaker.h) * mult;
            }
            
            // Streaming
            if (space.sections.liveStream) {
                if (space.type === 'small') {
                    totals.streaming.l += PRICES.streaming.webcam.l * mult;
                    totals.streaming.h += PRICES.streaming.webcam.h * mult;
                } else {
                    totals.streaming.l += (eq.cameras * PRICES.streaming.camera.l) * mult;
                    totals.streaming.h += (eq.cameras * PRICES.streaming.camera.h) * mult;
                }
            }

            // Video
            if (space.sections.video) {
                totals.video.l += (eq.screens * PRICES.video.screen.l) * mult;
                totals.video.h += (eq.screens * PRICES.video.screen.h) * mult;
            }

            // Lighting
            if (space.sections.lighting) {
                totals.lighting.l += PRICES.lighting.package.l * mult;
                totals.lighting.h += PRICES.lighting.package.h * mult;
            }

            // Stage/Drape
            if (space.sections.stage) {
                totals.stage.l += PRICES.stage.stage.l * mult;
                totals.stage.h += PRICES.stage.stage.h * mult;
            }
            if (space.sections.drape) {
                totals.stage.l += PRICES.stage.drape.l * mult;
                totals.stage.h += PRICES.stage.drape.h * mult;
            }

            // Labor
            totals.labor.l += totalHours * techs * PRICES.labor.techPerHour.l;
            totals.labor.h += totalHours * techs * PRICES.labor.techPerHour.h;
        });

        const grandTotal = {
            l: Object.values(totals).reduce((sum, cat) => sum + cat.l, 0),
            h: Object.values(totals).reduce((sum, cat) => sum + cat.h, 0)
        };

        return { totals, grandTotal, summary };
    };

    const estimates = getEstimates();

    const handleSendEstimate = (e) => {
        e.preventDefault();
        if (!contact.firstName.trim() || !contact.email.trim()) {
            setSubmitError('First Name and Email are required.');
            return;
        }
        setSubmitError('');

        let body = `New AV Estimate Request\n\n`;
        body += `--- Contact Information ---\n`;
        body += `Name: ${contact.firstName}\n`;
        body += `Email: ${contact.email}\n`;
        if (contact.phone) body += `Phone: ${contact.phone}\n`;
        if (contact.address) body += `Address: ${contact.address}\n`;
        if (contact.message) body += `Message:\n${contact.message}\n\n`;

        body += `--- Estimate Breakdown ---\n`;
        body += `Total Estimated Range: $${estimates.grandTotal.l.toLocaleString()} - $${estimates.grandTotal.h.toLocaleString()}\n`;
        body += `Total Days: ${estimates.summary.totalDays} | Total Hours: ${estimates.summary.totalHours} | Total Techs: ${estimates.summary.totalTechs}\n\n`;

        body += `--- Spaces Configured ---\n`;
        spaces.forEach((s, i) => {
            body += `Space ${i + 1}: ${SPACE_TYPES[s.type].name}\n`;
            body += `Days: ${s.days}, Hours: ${s.hoursPerDay.join(', ')}\n`;
            body += `Audio: ${s.sections.audio ? `Yes (Mics: ${s.equipment.mics}, Speakers: ${s.equipment.speakers}${s.equipment.polycom ? `, Polycom: 1` : ''})` : 'No'}\n`;
            if (s.type === 'small') {
                body += `Virtual Meeting: ${s.sections.liveStream ? 'Yes' : 'No'}\n`;
            } else {
                body += `Live Stream / Recording: ${s.sections.liveStream ? `Yes (Cameras: ${s.equipment.cameras})` : 'No'}\n`;
            }
            body += `Screens / Projectors: ${s.sections.video ? `Yes (Qty: ${s.equipment.screens})` : 'No'}\n`;
            if (s.type !== 'small') {
                body += `Lighting: ${s.sections.lighting ? 'Yes' : 'No'}\n`;
                if (['large', 'xl', 'outdoor'].includes(s.type)) {
                    body += `Stage: ${s.sections.stage ? 'Yes' : 'No'}\n`;
                    body += `Drape: ${s.sections.drape ? 'Yes' : 'No'}\n`;
                }
            }
            body += `\n`;
        });

        const subject = `New AV Estimate Request from ${contact.firstName}`;
        window.location.href = `mailto:info@harmonicwaveproductions.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };

    // --- Sub-components ---
    const NumberControl = ({ value, onChange, min = 0, max = 99, label, disabled = false }) => (
        <div className="flex items-center justify-between py-2 border-b border-slate-700/50 last:border-0">
            <span className="text-sm font-medium text-slate-300">{label}</span>
            <div className="flex items-center space-x-3">
                <button 
                    onClick={() => onChange(Math.max(min, value - 1))}
                    disabled={disabled || value <= min}
                    className="p-1 rounded-md text-slate-500 hover:text-teal-400 hover:bg-slate-700 disabled:opacity-30 transition-colors"
                >
                    <Minus size={18} />
                </button>
                <span className="w-6 text-center font-semibold text-white">{value}</span>
                <button 
                    onClick={() => onChange(Math.min(max, value + 1))}
                    disabled={disabled || value >= max}
                    className="p-1 rounded-md text-slate-500 hover:text-teal-400 hover:bg-slate-700 disabled:opacity-30 transition-colors"
                >
                    <Plus size={18} />
                </button>
            </div>
        </div>
    );

    const CheckboxControl = ({ checked, onChange, label }) => (
        <label className="flex items-center justify-between py-2 border-b border-slate-700/50 last:border-0 cursor-pointer group">
            <span className="text-sm font-medium text-slate-300 group-hover:text-teal-400 transition-colors">{label}</span>
            <div className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${checked ? 'bg-gradient-to-r from-blue-500 to-teal-400 border-transparent' : 'border-slate-600'}`}>
                {checked && <CheckSquare size={14} className="text-white" />}
            </div>
        </label>
    );

    const SectionToggle = ({ active, onToggle, icon: Icon, title }) => (
        <button 
            onClick={onToggle}
            className={`w-full flex items-center p-3 mb-2 rounded-lg border transition-all ${active ? 'border-teal-500 bg-slate-800' : 'border-slate-700 bg-slate-900/50 hover:bg-slate-800'}`}
        >
            <div className={`p-2 rounded-md mr-3 ${active ? 'bg-gradient-to-r from-blue-500 to-teal-400 text-white shadow-lg shadow-teal-900/20' : 'bg-slate-800 text-slate-400 border border-slate-700'}`}>
                <Icon size={18} />
            </div>
            <div className="flex-1 text-left">
                <h4 className={`font-semibold text-sm ${active ? 'text-teal-400' : 'text-slate-300'}`}>{title}</h4>
            </div>
            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${active ? 'border-teal-400' : 'border-slate-600'}`}>
                {active && <div className="w-2.5 h-2.5 bg-teal-400 rounded-full" />}
            </div>
        </button>
    );

    return (
        <div className="min-h-screen bg-[#0b1120] text-slate-200 font-sans p-4 md:p-8">
            <div className="max-w-6xl mx-auto space-y-8">
                
                {/* Header */}
                <div className="bg-slate-900 p-8 rounded-2xl shadow-2xl border border-slate-800 text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-teal-400"></div>
                    <h2 className="text-teal-400 font-bold tracking-widest uppercase text-sm mb-2">Harmonic Wave Productions</h2>
                    <h1 className="text-3xl md:text-5xl font-extrabold text-white mb-4 tracking-tight">AV Estimate Calculator</h1>
                    <p className="text-slate-400 max-w-2xl mx-auto text-lg">Configure your spaces and requirements to generate a real-time estimate for your upcoming event.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    
                    {/* Main Config Area */}
                    <div className="lg:col-span-8 space-y-6">
                        {spaces.map((space, index) => (
                            <div key={space.id} className="bg-slate-900 rounded-2xl shadow-xl border border-slate-800 overflow-hidden">
                                <div className="bg-slate-950 p-4 flex justify-between items-center text-white border-b border-slate-800">
                                    <h2 className="text-lg font-bold flex items-center">
                                        <Settings size={20} className="mr-2 text-teal-400" />
                                        Space Configuration {spaces.length > 1 ? `#${index + 1}` : ''}
                                    </h2>
                                    {spaces.length > 1 && (
                                        <button onClick={() => removeSpace(space.id)} className="text-slate-500 hover:text-red-400 transition-colors p-1">
                                            <Trash2 size={18} />
                                        </button>
                                    )}
                                </div>
                                
                                <div className="p-6">
                                    {/* Space Type Selection */}
                                    <div className="mb-8">
                                        <label className="block text-sm font-semibold text-slate-300 mb-2">Select Space Type</label>
                                        <select 
                                            value={space.type}
                                            onChange={(e) => updateSpace(space.id, 'type', e.target.value)}
                                            className="w-full bg-slate-950 border border-slate-700 text-white text-sm rounded-lg focus:ring-teal-500 focus:border-teal-500 block p-3 shadow-inner outline-none"
                                        >
                                            {Object.entries(SPACE_TYPES).map(([key, info]) => (
                                                <option key={key} value={key}>{info.name} ({info.desc})</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        
                                        {/* Equipment Sections Toggle & Config */}
                                        <div className="space-y-1">
                                            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 border-b border-slate-800 pb-2">Equipment Needs</h3>
                                            
                                            {/* Audio */}
                                            <SectionToggle active={space.sections.audio} onToggle={() => updateSection(space.id, 'audio', !space.sections.audio)} icon={Mic} title="Audio Support" />
                                            {space.sections.audio && (
                                                <div className="pl-4 ml-4 border-l-2 border-slate-700 mb-4 py-2">
                                                    <NumberControl label="Microphones" value={space.equipment.mics} onChange={(v) => updateEquipment(space.id, 'mics', v)} min={space.type === 'small' ? 0 : 1} max={space.type === 'small' ? 3 : 99} />
                                                    {space.type === 'small' && <NumberControl label="Polycom" value={space.equipment.polycom} onChange={(v) => updateEquipment(space.id, 'polycom', v)} max={1} />}
                                                    <NumberControl 
                                                        label="Speakers" 
                                                        value={space.equipment.speakers} 
                                                        onChange={(v) => updateEquipment(space.id, 'speakers', v)} 
                                                        min={space.type === 'small' ? 0 : space.type === 'medium' ? 2 : space.type === 'large' ? 2 : space.type === 'xl' ? 4 : 2} 
                                                        max={space.type === 'small' ? 1 : space.type === 'medium' ? 2 : space.type === 'large' ? 4 : 99} 
                                                        disabled={space.type === 'medium'}
                                                    />
                                                </div>
                                            )}

                                            {/* Live Stream / Virtual Meeting */}
                                            {space.type === 'small' ? (
                                                <SectionToggle active={space.sections.liveStream} onToggle={() => updateSection(space.id, 'liveStream', !space.sections.liveStream)} icon={Video} title="Virtual Meeting" />
                                            ) : (
                                                <>
                                                    <SectionToggle active={space.sections.liveStream} onToggle={() => updateSection(space.id, 'liveStream', !space.sections.liveStream)} icon={Video} title="Live Stream / Recording" />
                                                    {space.sections.liveStream && (
                                                        <div className="pl-4 ml-4 border-l-2 border-slate-700 mb-4 py-2">
                                                            <NumberControl label="Cameras" value={space.equipment.cameras} onChange={(v) => updateEquipment(space.id, 'cameras', v)} min={1} max={3} />
                                                        </div>
                                                    )}
                                                </>
                                            )}

                                            {/* Video Screens */}
                                            <SectionToggle active={space.sections.video} onToggle={() => updateSection(space.id, 'video', !space.sections.video)} icon={Monitor} title="Screens & Projectors" />
                                            {space.sections.video && (
                                                <div className="pl-4 ml-4 border-l-2 border-slate-700 mb-4 py-2">
                                                    <NumberControl label="Screens/Projectors" value={space.equipment.screens} onChange={(v) => updateEquipment(space.id, 'screens', v)} min={1} max={space.type === 'small' ? 1 : 2} />
                                                </div>
                                            )}

                                            {/* Lighting (Not small) */}
                                            {space.type !== 'small' && (
                                                <>
                                                    <SectionToggle active={space.sections.lighting} onToggle={() => updateSection(space.id, 'lighting', !space.sections.lighting)} icon={Lightbulb} title="Lighting" />
                                                    
                                                    {/* Stage/Drape */}
                                                    {['large', 'xl', 'outdoor'].includes(space.type) && (
                                                        <>
                                                            <SectionToggle active={space.sections.stage} onToggle={() => updateSection(space.id, 'stage', !space.sections.stage)} icon={Square} title="Stage" />
                                                            <SectionToggle active={space.sections.drape} onToggle={() => updateSection(space.id, 'drape', !space.sections.drape)} icon={Square} title="Drape" />
                                                        </>
                                                    )}
                                                </>
                                            )}
                                        </div>

                                        {/* Scheduling & Labor Config */}
                                        <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 self-start shadow-inner">
                                            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 border-b border-slate-800 pb-2 flex items-center justify-between">
                                                Schedule & Labor
                                                <span className="bg-teal-500/10 text-teal-400 border border-teal-500/20 py-1 px-2 rounded-full text-xs normal-case">{calculateTechs(space)} Tech(s) req.</span>
                                            </h3>
                                            
                                            <div className="mb-6">
                                                <label className="block text-sm font-semibold text-slate-300 mb-2">Total Days</label>
                                                <div className="flex items-center">
                                                    <button onClick={() => updateSpace(space.id, 'days', space.days - 1)} disabled={space.days <= 1} className="p-2 bg-slate-900 border border-slate-700 rounded-l-lg hover:bg-slate-800 text-slate-300"><Minus size={16}/></button>
                                                    <input type="text" readOnly value={space.days} className="w-16 text-center border-y border-slate-700 bg-slate-900 text-white py-2 font-semibold outline-none" />
                                                    <button onClick={() => updateSpace(space.id, 'days', space.days + 1)} className="p-2 bg-slate-900 border border-slate-700 rounded-r-lg hover:bg-slate-800 text-slate-300"><Plus size={16}/></button>
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                <label className="block text-sm font-semibold text-slate-300">Hours per Day</label>
                                                {space.hoursPerDay.map((hours, dayIdx) => (
                                                    <div key={dayIdx} className="flex justify-between items-center bg-slate-900 p-3 rounded-lg border border-slate-700 shadow-sm">
                                                        <span className="text-sm font-medium text-slate-400">Day {dayIdx + 1}</span>
                                                        <div className="flex items-center">
                                                            <button onClick={() => updateHours(space.id, dayIdx, hours - 1)} className="p-1 text-slate-500 hover:text-teal-400"><Minus size={16}/></button>
                                                            <span className="w-8 text-center font-bold text-white">{hours}</span>
                                                            <button onClick={() => updateHours(space.id, dayIdx, hours + 1)} className="p-1 text-slate-500 hover:text-teal-400"><Plus size={16}/></button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                    </div>
                                </div>
                            </div>
                        ))}

                        <button 
                            onClick={addSpace}
                            className="w-full py-4 border-2 border-dashed border-slate-700 bg-slate-900/50 rounded-2xl text-slate-400 font-semibold hover:border-teal-500 hover:text-teal-400 hover:bg-slate-800 transition-all flex items-center justify-center"
                        >
                            <Plus size={20} className="mr-2" /> Add Another Space
                        </button>
                    </div>

                    {/* Estimate Summary Panel (Sticky) */}
                    <div className="lg:col-span-4 relative">
                        <div className="sticky top-8 bg-slate-900 rounded-2xl shadow-2xl border border-slate-800 overflow-hidden text-white flex flex-col max-h-[calc(100vh-4rem)]">
                            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-teal-400 z-10"></div>
                            <div className="overflow-y-auto custom-scrollbar flex flex-col h-full w-full">
                                
                                <div className="p-6 bg-slate-900 border-b border-slate-800 text-center flex-shrink-0 pt-8">
                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-teal-400/20 flex items-center justify-center mx-auto mb-3 border border-teal-500/30">
                                        <Calculator size={24} className="text-teal-400" />
                                    </div>
                                    <h3 className="text-xl font-bold text-white">Estimate Breakdown</h3>
                                    <p className="text-sm text-slate-400 mt-1">Real-time cost projection</p>
                                </div>

                                {/* Summary Metrics */}
                                <div className="grid grid-cols-3 gap-px bg-slate-800 flex-shrink-0 border-b border-slate-800">
                                    <div className="p-3 bg-slate-900 text-center">
                                        <div className="text-2xl font-bold text-white">{estimates.summary.totalDays}</div>
                                        <div className="text-xs text-slate-500 uppercase font-semibold tracking-wider">Days</div>
                                    </div>
                                    <div className="p-3 bg-slate-900 text-center">
                                        <div className="text-2xl font-bold text-white">{estimates.summary.totalHours}</div>
                                        <div className="text-xs text-slate-500 uppercase font-semibold tracking-wider">Total Hrs</div>
                                    </div>
                                    <div className="p-3 bg-slate-900 text-center">
                                        <div className="text-2xl font-bold text-white">{estimates.summary.totalTechs}</div>
                                        <div className="text-xs text-slate-500 uppercase font-semibold tracking-wider">Techs</div>
                                    </div>
                                </div>

                                {/* Cost Breakdown Table */}
                                <div className="p-6 flex-shrink-0 bg-slate-900 border-b border-slate-800">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-slate-500 text-left border-b border-slate-800">
                                                <th className="pb-3 font-semibold tracking-wider uppercase text-xs">Category</th>
                                                <th className="pb-3 font-semibold tracking-wider uppercase text-xs text-right">Low</th>
                                                <th className="pb-3 font-semibold tracking-wider uppercase text-xs text-right">High</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-800/50">
                                            {[
                                                { key: 'audio', label: 'Audio Eq.' },
                                                { key: 'streaming', label: 'Stream/Record' },
                                                { key: 'video', label: 'Screens/Proj.' },
                                                { key: 'lighting', label: 'Lighting Eq.' },
                                                { key: 'stage', label: 'Stage & Drape' },
                                                { key: 'labor', label: 'Labor (Techs)' }
                                            ].map((row) => (
                                                <tr key={row.key} className="group hover:bg-slate-800/50 transition-colors">
                                                    <td className="py-3 font-medium text-slate-300 group-hover:text-white transition-colors">{row.label}</td>
                                                    <td className="py-3 text-right font-mono text-slate-400 group-hover:text-teal-300">${estimates.totals[row.key].l.toLocaleString()}</td>
                                                    <td className="py-3 text-right font-mono text-slate-400 group-hover:text-teal-300">${estimates.totals[row.key].h.toLocaleString()}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {/* Grand Total */}
                                <div className="p-6 bg-gradient-to-r from-blue-600 to-teal-500 flex-shrink-0 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 -mr-8 -mt-8 w-32 h-32 rounded-full bg-white opacity-10 blur-2xl"></div>
                                    <div className="text-blue-100 text-sm font-semibold uppercase tracking-wider mb-1">Estimated Range</div>
                                    <div className="text-3xl font-extrabold text-white flex justify-between items-end tracking-tight drop-shadow-md">
                                        <span>${estimates.grandTotal.l.toLocaleString()}</span>
                                        <span className="text-xl text-teal-100 font-medium px-2">-</span>
                                        <span>${estimates.grandTotal.h.toLocaleString()}</span>
                                    </div>
                                    <p className="text-xs text-blue-100 mt-3 text-center opacity-80">Taxes & venue fees not included.</p>
                                </div>
                                
                                {/* Contact & Send Form */}
                                <div className="p-6 bg-slate-900 flex-shrink-0">
                                    <h4 className="text-lg font-bold text-white mb-4 flex items-center">
                                        <Mail size={18} className="mr-2 text-teal-400" /> Send Estimate
                                    </h4>
                                    {submitError && (
                                        <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start text-red-300 text-sm">
                                            <AlertCircle size={16} className="mr-2 mt-0.5 flex-shrink-0 text-red-400" />
                                            <p>{submitError}</p>
                                        </div>
                                    )}
                                    <div className="space-y-3">
                                        <input type="text" placeholder="First Name *" value={contact.firstName} onChange={e => setContact({...contact, firstName: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none transition-all shadow-inner" />
                                        <input type="email" placeholder="Email Address *" value={contact.email} onChange={e => setContact({...contact, email: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none transition-all shadow-inner" />
                                        <input type="tel" placeholder="Phone Number (Optional)" value={contact.phone} onChange={e => setContact({...contact, phone: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none transition-all shadow-inner" />
                                        <input type="text" placeholder="Event Address (Optional)" value={contact.address} onChange={e => setContact({...contact, address: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none transition-all shadow-inner" />
                                        <textarea placeholder="Comments or Special Requests (Optional)" rows={3} value={contact.message} onChange={e => setContact({...contact, message: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-white placeholder-slate-500 focus:border-teal-500 focus:ring-1 focus:ring-teal-500 outline-none resize-none transition-all shadow-inner"></textarea>
                                        
                                        <button onClick={handleSendEstimate} className="w-full bg-gradient-to-r from-blue-600 to-teal-500 hover:from-blue-500 hover:to-teal-400 text-white font-bold py-3 px-4 rounded-lg transition-all flex items-center justify-center mt-4 shadow-lg shadow-teal-900/40 hover:shadow-teal-900/60 transform hover:-translate-y-0.5">
                                            <Send size={18} className="mr-2" /> Send Request to Harmonic Wave
                                        </button>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            {/* Minimal CSS for custom scrollbar within the dark theme panel */}
            <style dangerouslySetInnerHTML={{__html: `
                .custom-scrollbar::-webkit-scrollbar { width: 6px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #475569; }
            `}} />
        </div>
    );
}