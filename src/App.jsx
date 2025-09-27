import React, { useState, useEffect, useMemo, useCallback } from 'react';

// --- API Configuration (Gemini LLM) ---
const API_KEY = ""; // Placeholder for Gemini API Key
const API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent";

// --- Utility Functions for Local Storage & Data Management ---
const storage = {
  get: (key, defaultValue = null) => {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : defaultValue;
    } catch (error) {
      console.error('Error reading localStorage:', error);
      return defaultValue;
    }
  },
  set: (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Error writing to localStorage:', error);
    }
  }
};

// --- LLM API Call with Exponential Backoff ---
const generateGeminiContent = async (userQuery, systemPrompt) => {
    const payload = {
        contents: [{ parts: [{ text: userQuery }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] },
    };

    let response = null;
    let delay = 1000;
    const maxRetries = 3;

    for (let i = 0; i < maxRetries; i++) {
        try {
            response = await fetch(`${API_URL}?key=${API_KEY}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                const result = await response.json();
                const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
                return text || "Error: Could not retrieve content.";
            } else if (response.status === 429) {
                await new Promise(resolve => setTimeout(resolve, delay));
                delay *= 2;
            } else {
                const errorText = await response.text();
                throw new Error(`API failed with status ${response.status}: ${errorText}`);
            }
        } catch (error) {
            if (i === maxRetries - 1) {
                console.error("Gemini API Error:", error);
                return `Error: Failed to generate content.`;
            }
            await new Promise(resolve => setTimeout(resolve, delay));
            delay *= 2;
        }
    }
    return "Error: Request failed after multiple retries.";
};


// --- Seed Data (Updated Name and new Mock Analytics) ---
const initialSkills = [
  { id: 'js', name: 'JavaScript/React', category: 'Tech' },
  { id: 'ai', name: 'AI/ML', category: 'Tech' },
  { id: 'data', name: 'Data Analysis', category: 'Tech' },
  { id: 'python', name: 'Python/Django', category: 'Tech' },
  { id: 'market', name: 'Digital Marketing', category: 'Business' },
  { id: 'finance', name: 'Financial Modeling', category: 'Business' },
];

const initialInternships = [
  { id: 'i1', title: 'Full Stack Dev Intern', company: 'Innovate Solutions', domain: 'IT & Analytics', salary: '₹30,000/mo', location: 'Urban', duration: '6 Months', requiredSkills: ['js', 'python'], status: 'Open', description: 'Build and deploy Python/React components for enterprise clients.' },
  { id: 'i2', title: 'ML Research Assistant', company: 'AI Nexus Lab', domain: 'R&D', salary: '₹45,000/mo', location: 'Remote', duration: '9 Months', requiredSkills: ['ai', 'python'], status: 'Open', description: 'Assist in developing neural network models for predictive analysis.' },
  { id: 'i3', title: 'Content & SEO Specialist', company: 'BizGrow Marketing', domain: 'Marketing & Sales', salary: '₹20,000/mo', location: 'Remote', duration: '4 Months', requiredSkills: ['market'], status: 'Open', description: 'Plan and execute digital marketing campaigns with a focus on SEO.' },
  { id: 'i4', title: 'Equity Analyst Intern', company: 'Global Finance Corp', domain: 'Finance', salary: '₹35,000/mo', location: 'Urban', duration: '6 Months', requiredSkills: ['finance', 'data'], status: 'Closed', description: 'Perform detailed financial statement analysis and valuation.' },
];

const initialUserData = {
  name: 'Sumit Dubey', // UPDATED NAME
  major: 'B.Tech Computer Science',
  enrolledSkills: ['js', 'data'], 
  currentInternshipId: 'i1',
  totalCreditsEarned: 0, 
  logbook: [],
  coverLetterHistory: [], 
  resumeFile: 'sumit_dubey_resume.pdf', // UPDATED NAME
  // Visualization Data
  lackingSkills: [
    { name: 'AI/ML', percentage: 40, color: '#FF7043' }, 
    { name: 'Financial Modeling', percentage: 30, color: '#4DB6AC' }, 
    { name: 'Django/Flask', percentage: 15, color: '#9575CD' }, 
    { name: 'Advanced SQL', percentage: 15, color: '#FFCA28' }, 
  ],
  applicationStatus: [
    { status: 'Applied', count: 12, color: '#4DB6AC' }, 
    { status: 'Interview', count: 3, color: '#FFCA28' }, 
    { status: 'Offer Received', count: 1, color: '#81C784' }, 
    { status: 'Rejected', count: 6, color: '#E57373' }, 
  ]
};

const internshipDomains = ['All Domains', 'IT & Analytics', 'R&D', 'Marketing & Sales', 'Finance'];

// New mock data for Faculty
const facultyAnalyticsData = {
  reportStatus: [
    { status: 'Approved', count: 120, color: '#4DB6AC' }, 
    { status: 'Pending Review', count: 15, color: '#FFCA28' }, 
    { status: 'Returned for Edit', count: 5, color: '#FF7043' }, 
  ],
  menteePerformance: [
    { status: 'Excellent', count: 15, color: '#5E35B1' }, 
    { status: 'Good', count: 25, color: '#4DB6AC' }, 
    { status: 'Needs Improvement', count: 2, color: '#E57373' }, 
  ],
};

// New mock data for Industry/Employer
const industryAnalyticsData = {
  applicantFunnel: [
    { stage: 'Posted', count: 300, color: '#5E35B1' },
    { stage: 'Shortlisted', count: 80, color: '#4DB6AC' },
    { stage: 'Interviewing', count: 25, color: '#FF7043' },
    { stage: 'Hired', count: 5, color: '#81C784' },
  ],
  openingDistribution: [
    { domain: 'IT & Analytics', count: 4, color: '#4DB6AC' },
    { domain: 'R&D', count: 2, color: '#FF7043' },
    { domain: 'Marketing & Sales', count: 1, color: '#9575CD' },
  ],
  internPerformanceHistory: [
    { name: 'S. Dubey', rating: 4.8, color: '#4DB6AC' },
    { name: 'A. Sharma', rating: 4.5, color: '#FF7043' },
    { name: 'P. Khan', rating: 4.9, color: '#5E35B1' },
  ]
};


// --- Component: Icon Set ---
const Icon = ({ name, size = 20, className = '' }) => {
  const icons = {
    Home: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
    Briefcase: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>,
    Users: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
    BookOpen: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>,
    BarChart: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" x2="12" y1="20" y2="10"/><line x1="18" x2="18" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="16"/></svg>,
    Bell: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18.36 17.5a2 2 0 0 0 2-2v-4a8 8 0 1 0-16 0v4a2 2 0 0 0 2 2h12.36Z"/><path d="M9 17.5a3 3 0 1 1 6 0"/></svg>,
    CheckCircle: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.6-8.9M22 4L12 14.01l-3-3"/></svg>,
    Plus: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12h14"/></svg>,
    Monitor: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="15" x="2" y="7" rx="2" ry="2"/><path d="M12 19v2m-3-3h6"/></svg>,
    DollarSign: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" x2="12" y1="2" y2="22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>,
    Sun: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.22 4.22l1.42 1.42m12.72 12.72l1.42 1.42M2 12h2m16 0h2M4.22 19.78l1.42-1.42m12.72-12.72l1.42-1.42"/></svg>,
    Moon: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>,
    User: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
    FileText: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" x2="8" y1="13" y2="13"/><line x1="16" x2="8" y1="17" y2="17"/><line x1="10" x2="8" y1="9" y2="9"/></svg>,
    Target: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
    Sparkles: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9.9 14.9L9 21l3-1.6 3 1.6-1.1-6.1L18 10l-6.8-.7L12 3l-1.2 6.3L4 10z"/></svg>,
    Loader: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="animate-spin"><path d="M21 12a9 9 0 0 0-9-9 9 9 0 0 0-9 9 9 9 0 0 0 9 9 9 9 0 0 0 9-9z"/><path d="M12 3v3m0 12v3m9-9h-3M3 12H6m15-6h-3M6 6H3m15 12h-3M6 18H3"/></svg>,
    Star: (props) => <svg {...props} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  };
  const SelectedIcon = icons[name];
  return SelectedIcon ? <SelectedIcon size={size} className={className} /> : null;
};

// --- Component: Theme Toggle ---
const ThemeToggle = ({ theme, toggleTheme }) => (
    <button
        onClick={toggleTheme}
        className="p-2 ml-4 rounded-full transition duration-300 transform hover:scale-[1.15] active:scale-90"
        style={{ color: theme === 'dark' ? '#4DB6AC' : '#5E35B1' }} 
        aria-label="Toggle Theme"
    >
        {theme === 'dark' ? <Icon name="Sun" size={24} /> : <Icon name="Moon" size={24} />}
    </button>
);

// --- Component: Nav Bar (Fixed Header) ---
const NavBar = ({ currentRole, setCurrentRole, theme, toggleTheme }) => {
  const isDark = theme === 'dark';
  const navClass = isDark 
    ? 'bg-[#152033] border-b border-gray-800 shadow-2xl' 
    : 'bg-white border-b border-gray-200 shadow-lg';
  const logoColor = isDark ? 'text-teal-400' : 'text-indigo-600';

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-sm bg-opacity-95 ${navClass}`}>
      <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
                    <div className="flex items-center">
                        <button onClick={() => setCurrentRole(null)} className={`text-2xl font-extrabold transition duration-300 transform hover:scale-105 ${logoColor}`}>
                            Campus <span className={isDark ? 'text-white' : 'text-gray-800'}>Sync</span>
                        </button>
                    </div>
                    <div className="flex items-center">
                        <span className={isDark ? 'text-gray-400' : 'text-gray-600'}>
                                {currentRole && currentRole !== 'landing' ? `Role: ${currentRole.charAt(0).toUpperCase() + currentRole.slice(1)}` : 'Gateway'}
                        </span>
                        <ThemeToggle theme={theme} toggleTheme={toggleTheme} />
                    </div>
        </div>
      </div>
    </nav>
  );
};

// --- Component: Sidebar Navigation ---
const Sidebar = ({ currentPage, setCurrentPage, currentRole, theme }) => {
    const isDark = theme === 'dark';
    const sidebarBg = isDark ? 'bg-[#152033] border-r border-gray-800' : 'bg-white border-r border-gray-200';
    const linkActive = isDark ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/50' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-400/50';
    const linkInactive = isDark ? 'text-gray-400 hover:bg-gray-800' : 'text-gray-700 hover:bg-indigo-50 hover:text-indigo-600';
    const iconColor = isDark ? 'text-teal-400' : 'text-indigo-600';

    const navItems = useMemo(() => {
        switch(currentRole) {
          case 'student':
            return [
              { name: 'Dashboard', icon: 'Home', page: 'student_dashboard' },
              { name: 'Profile', icon: 'User', page: 'profile_management' }, 
              { name: 'Opportunities', icon: 'Briefcase', page: 'internships' },
              { name: 'Logbook/Reports', icon: 'FileText', page: 'logbook' },
              { name: 'Skills Matrix', icon: 'Target', page: 'skills' },
            ];
          case 'faculty':
            return [
              { name: 'Dashboard', icon: 'Home', page: 'faculty_dashboard' },
              { name: 'Approval Queue', icon: 'CheckCircle', page: 'mentee_approvals' },
              { name: 'Mentee Analytics', icon: 'BarChart', page: 'mentee_analytics' },
              { name: 'Assignments & Docs', icon: 'BookOpen', page: 'add_assignment' },
            ];
          case 'industry':
          case 'employer':
            return [
              { name: 'Dashboard', icon: 'Home', page: 'industry_dashboard' },
              { name: 'Post/Manage Openings', icon: 'Plus', page: 'post_opening' },
              { name: 'Applicant Funnel', icon: 'BarChart', page: 'applicant_review' },
              { name: 'Internship History', icon: 'FileText', page: 'intern_history' },
            ];
          default:
            return [];
        }
    }, [currentRole]);


    return (
        <div className={`hidden md:block fixed top-16 left-0 h-[calc(100vh-64px)] w-64 p-4 ${sidebarBg} transition-all duration-300`}>
            {navItems.map((item) => (
                <button
                    key={item.page}
                    onClick={() => setCurrentPage(item.page)}
                    className={`w-full flex items-center p-3 my-2 rounded-xl text-base font-semibold transition duration-300 transform hover:scale-[1.02] active:scale-[0.99] ${
                        currentPage === item.page ? linkActive : linkInactive
                    }`}
                >
                    <Icon name={item.icon} size={20} className={`mr-3 ${currentPage === item.page ? 'text-white' : iconColor}`} />
                    {item.name}
                </button>
            ))}
        </div>
    );
}

// --- Component: Pie Chart (Inline SVG - Corrected Logic and Styling) ---
const PieChart = ({ data, size = 150, showLegend = true, title = "" }) => {
    const radius = (size - 30) / 2; // Better spacing for laptop dimensions
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    const total = data.reduce((sum, item) => sum + (item.percentage || item.count), 0);

    return (
        <div className="flex flex-col items-center">
            {title && <h4 className="text-lg font-semibold mb-4 text-white" style={{ fontFamily: 'var(--font-modern)' }}>{title}</h4>}
            <div className="relative" style={{ width: size, height: size }}>
                <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="mx-auto drop-shadow-lg">
                    {/* Background circle for better visual */}
                    <circle
                        r={radius}
                        cx={size / 2}
                        cy={size / 2}
                        fill="transparent"
                        stroke="rgba(255,255,255,0.1)"
                        strokeWidth="12"
                    />
                    {data.map((item, index) => {
                        const value = item.percentage || item.count;
                        const normalizedPercentage = value / total;
                        const strokeDasharray = `${normalizedPercentage * circumference} ${circumference}`;
                        
                        const element = (
                            <circle
                                key={index}
                                r={radius}
                                cx={size / 2}
                                cy={size / 2}
                                fill="transparent"
                                stroke={item.color}
                                strokeWidth="12"
                                strokeDasharray={strokeDasharray}
                                strokeDashoffset={-offset * circumference}
                                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                                style={{ 
                                    transition: 'stroke-dasharray 1s ease-out, stroke-width 0.3s ease, filter 0.3s ease',
                                    cursor: 'pointer',
                                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))'
                                }}
                                className="hover:stroke-width-16 hover:brightness-110"
                            />
                        );
                        offset += normalizedPercentage;
                        return element;
                    })}
                    {/* Center text with better styling */}
                    <text 
                        x={size / 2} 
                        y={size / 2 - 5} 
                        textAnchor="middle" 
                        dominantBaseline="middle" 
                        className="font-bold fill-white drop-shadow-lg"
                        style={{ 
                            fontSize: size * 0.12,
                            fontFamily: 'var(--font-modern)'
                        }}
                    >
                        {total}
                    </text>
                    <text 
                        x={size / 2} 
                        y={size / 2 + 10} 
                        textAnchor="middle" 
                        dominantBaseline="middle" 
                        className="text-xs fill-gray-300"
                        style={{ 
                            fontSize: size * 0.06,
                            fontFamily: 'var(--font-elegant)'
                        }}
                    >
                        Total
                    </text>
                </svg>
            </div>
            {showLegend && (
                <div className="mt-6 space-y-3 w-full max-w-xs">
                    {data.map((item, index) => (
                        <div key={index} className="flex items-center justify-between text-sm text-gray-200 hover:bg-gray-700/50 p-2 rounded-lg transition duration-200">
                            <div className="flex items-center">
                                <span className="h-4 w-4 rounded-full mr-3 shadow-sm" style={{ backgroundColor: item.color }}></span>
                                <span className="font-medium" style={{ fontFamily: 'var(--font-elegant)' }}>{item.name || item.status}</span>
                            </div>
                            <span className="font-bold text-white" style={{ fontFamily: 'var(--font-modern)' }}>
                                {item.percentage || item.count} ({((item.percentage || item.count) / total * 100).toFixed(0)}%)
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};


// --- View: Landing Page (Extraordinary Design) ---
const LandingPage = ({ setCurrentRole, theme }) => {
    const isDark = theme === 'dark';
    const stats = [
        { value: '250+', label: 'Internships Posted', icon: 'Briefcase', color: 'text-[#4DB6AC]' },
        { value: '95%', label: 'NEP Compliance Rate', icon: 'CheckCircle', color: 'text-[#FF7043]' },
        { value: '4.7/5', label: 'Faculty Mentor Score', icon: 'Users', color: 'text-[#FFCA28]' },
    ];
    
    const roles = [
        { name: 'Student', desc: 'Find opportunities, build profile, use AI tools.', icon: 'User', color: 'bg-[#5E35B1]', role: 'student' },
        { name: 'Faculty Mentor', desc: 'Approve logs, manage mentees, track reports.', icon: 'Users', color: 'bg-[#4DB6AC]', role: 'faculty' },
        { name: 'Industry Partner', desc: 'Post openings, manage applications, collaborate.', icon: 'Monitor', color: 'bg-[#FF7043]', role: 'industry' },
        { name: 'Employer', desc: 'Post final placements, view certified candidates.', icon: 'DollarSign', color: 'bg-[#78909C]', role: 'employer' },
    ];

    const landingBg = isDark ? 'bg-[#0A192F]' : 'bg-gradient-to-br from-indigo-50 to-teal-50';
    const textColor = isDark ? 'text-white' : 'text-gray-800';
    const cardBg = isDark ? 'bg-[#132A46]' : 'bg-white';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

    return (
        <div className={`min-h-screen pt-16 flex flex-col items-center justify-center p-8 relative overflow-hidden ${landingBg}`}>
            
            {/* Gradient Background Effect */}
            <div className="absolute inset-0 z-0 opacity-20">
                <div className="absolute top-1/4 left-1/4 h-64 w-64 bg-indigo-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
                <div className="absolute top-1/2 right-1/4 h-64 w-64 bg-teal-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>
            </div>

            <div className="text-center mb-12 animate-fade-in-up z-10">
                <p className={`text-sm tracking-widest uppercase font-bold mb-2 ${isDark ? 'text-teal-400' : 'text-indigo-600'}`}>Actively Powering Campus Success</p>
                <h1 className={`text-7xl font-extrabold leading-tight md:text-8xl ${textColor}`}>
                    Campus <span className={isDark ? 'text-teal-400' : 'text-indigo-600'}>Sync</span>.
                </h1>
                <p className={`mt-4 text-xl max-w-4xl mx-auto font-medium ${subTextColor}`}>
                    A unified, insight-driven platform connecting students, faculty, and employers for **NEP 2020 experiential learning** and career readiness.
                </p>
            </div>

            {/* Achievements Section */}
            <div className="grid grid-cols-3 gap-8 mb-16 w-full max-w-4xl animate-slide-in-top z-10">
                {stats.map((stat) => (
                    <div key={stat.label} className={`${cardBg} p-6 rounded-2xl shadow-xl flex flex-col items-center justify-center transition duration-300 transform hover:scale-[1.05] hover:shadow-2xl`}>
                        <Icon name={stat.icon} size={36} className={`${stat.color} mb-2`} />
                        <span className={`text-4xl font-bold ${textColor}`}>{stat.value}</span>
                        <p className={`text-sm font-medium mt-1 ${subTextColor}`}>{stat.label}</p>
                    </div>
                ))}
            </div>

            {/* Role Selection */}
            <div className="w-full max-w-6xl z-10">
                <h2 className={`text-3xl font-bold text-center mb-8 ${textColor}`}>Choose Your Portal</h2>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {roles.map((role) => (
                        <button
                            key={role.name}
                            onClick={() => setCurrentRole(role.role)}
                            className={`p-6 rounded-2xl text-white shadow-xl flex flex-col items-center text-center transition duration-300 transform hover:scale-[1.08] hover:shadow-2xl active:scale-[0.95] ${role.color}`}
                        >
                            <Icon name={role.icon} size={48} className="mb-3" />
                            <h3 className="text-xl font-bold">{role.name}</h3>
                            <p className="text-sm opacity-80 mt-1">{role.desc}</p>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};

// --- View: Student Dashboard ---
const ApplicationStatusChart = ({ data, theme }) => {
    const isDark = theme === 'dark';
    const textColor = isDark ? 'text-gray-100' : 'text-gray-800';
    const subTextColor = isDark ? 'text-gray-300' : 'text-gray-600';
    const total = data.reduce((sum, item) => sum + item.count, 0);

    return (
        <div className="flex flex-col items-center h-full">
            <h4 className={`text-lg font-semibold mb-3 ${textColor}`} style={{ fontFamily: 'var(--font-modern)' }}>Application Status</h4>
            <PieChart data={data.filter(d => d.count > 0)} size={140} showLegend={false} />
            <div className="mt-3 space-y-1 w-full">
                {data.map((item, index) => (
                    <div key={index} className={`flex items-center justify-between text-xs ${subTextColor}`}>
                        <div className="flex items-center">
                            <span className="h-2 w-2 rounded-full mr-2" style={{ backgroundColor: item.color }}></span>
                            <span className="font-medium" style={{ fontFamily: 'var(--font-elegant)' }}>{item.status}</span>
                        </div>
                        <span className={`font-bold ${textColor}`} style={{ fontFamily: 'var(--font-modern)' }}>{item.count}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

const StudentDashboard = ({ userData, currentInternship, theme, setCurrentPage }) => {
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
    const primaryText = isDark ? 'text-teal-400' : 'text-indigo-600';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

    return (
        <div className="w-full">
            <div className="grid grid-cols-1 gap-4">
                {/* Main Content Area */}
                <div className="space-y-6">
                    <div className={`${cardClass} p-6 rounded-2xl transition duration-300`}>
                        <h2 className="text-3xl font-extrabold" style={{ fontFamily: 'var(--font-modern)' }}>Welcome back, {userData.name}!</h2>
                        <p className={`text-lg mt-1 ${primaryText}`} style={{ fontFamily: 'var(--font-elegant)' }}>{userData.major}</p>
                        <p className={`mt-4 ${subTextColor} text-base`} style={{ fontFamily: 'var(--font-elegant)' }}>
                            Track your experiential learning journey. Your next career opportunity is a click away.
                        </p>
                        <div className='mt-4 flex flex-col sm:flex-row gap-2 sm:gap-3'>
                            <button onClick={() => setCurrentPage('internships')} className="py-2 px-4 bg-indigo-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] shadow-md shadow-indigo-400/50 text-sm sm:text-base">
                               <Icon name="Briefcase" size={16} className='inline mr-1' /> Browse 12+ Opportunities
                            </button>
                            <button onClick={() => setCurrentPage('profile_management')} className="py-2 px-4 bg-teal-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] shadow-md shadow-teal-400/50 text-sm sm:text-base">
                               <Icon name="User" size={16} className='inline mr-1' /> Update Profile
                            </button>
                        </div>
                    </div>
                
                    {/* Top Row: Skills, Internship, and Application Status */}
                    <div className='grid grid-cols-1 lg:grid-cols-3 gap-4'>
                        <div className={`${cardClass} p-4 rounded-2xl border-l-4 border-[#FF7043] transition duration-300`}>
                            <h3 className="text-lg font-bold text-[#FF7043] mb-2 flex items-center" style={{ fontFamily: 'var(--font-modern)' }}>
                                <Icon name="Target" className="mr-2" size={18} /> Skill Development Areas
                            </h3>
                            <p className={`text-xs ${subTextColor} mb-3`} style={{ fontFamily: 'var(--font-elegant)' }}>Focus areas for 2026 placements</p>
                            <div className='flex flex-col justify-between items-center gap-3'>
                                <PieChart data={userData.lackingSkills} size={120} showLegend={false} />
                                <div className='space-y-1 text-xs w-full'>
                                    {userData.lackingSkills.slice(0, 3).map((skill, index) => (
                                        <div key={index} className='flex items-center font-medium'>
                                            <span className="h-2 w-2 rounded-full mr-2" style={{ backgroundColor: skill.color }}></span>
                                            {skill.name}
                                        </div>
                                    ))}
                                    <button onClick={() => setCurrentPage('skills')} className="text-xs text-indigo-400 hover:underline mt-1 block">View Skill Matrix</button>
                                </div>
                            </div>
                        </div>
                        
                        <div className={`${cardClass} p-4 rounded-2xl border-l-4 border-[#5E35B1] transition duration-300`}>
                            <h3 className="text-lg font-bold text-[#5E35B1] mb-2" style={{ fontFamily: 'var(--font-modern)' }}>Current Internship</h3>
                            <p className="text-lg font-semibold" style={{ fontFamily: 'var(--font-elegant)' }}>{currentInternship.title}</p>
                            <p className={`text-gray-400 mb-3 ${subTextColor} text-sm`} style={{ fontFamily: 'var(--font-elegant)' }}>{currentInternship.company}</p>
                            <p className="flex items-center text-xs font-semibold">
                                <Icon name="DollarSign" size={14} className="mr-1 text-teal-400" /> {currentInternship.salary}
                            </p>
                            <p className={`flex items-center text-xs ${subTextColor} mt-1`}>
                                <Icon name="Briefcase" size={14} className="mr-1 text-teal-400" /> {currentInternship.domain}
                            </p>
                            <button onClick={() => setCurrentPage('logbook')} className="text-xs text-teal-400 hover:underline mt-3 block">View Logbook</button>
                        </div>

                        {/* Application Status - Moved from right sidebar */}
                        <div className={`${cardClass} p-4 rounded-2xl border-l-4 border-[#4DB6AC] transition duration-300`}>
                            <ApplicationStatusChart data={userData.applicationStatus} theme={theme} />
                        </div>
                    </div>
                
                    {/* Upcoming Interviews Section */}
                    <div className={`${cardClass} p-4 rounded-2xl border-l-4 border-purple-500`}>
                        <h3 className="text-lg font-bold text-purple-400 mb-3 flex items-center" style={{ fontFamily: 'var(--font-modern)' }}>
                            <Icon name="CheckCircle" className="mr-2" size={18} /> Upcoming Interviews
                        </h3>
                        <div className="space-y-3">
                            {[
                                { company: 'TechCorp Solutions', position: 'Software Engineer', date: '2024-11-20', time: '10:00 AM', type: 'Technical' },
                                { company: 'DataFlow Inc', position: 'Data Analyst', date: '2024-11-22', time: '2:30 PM', type: 'HR + Technical' },
                                { company: 'InnovateLabs', position: 'Frontend Developer', date: '2024-11-25', time: '11:00 AM', type: 'Technical' }
                            ].map((interview, index) => (
                                <div key={index} className="p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition duration-200">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <h4 className="font-semibold text-white" style={{ fontFamily: 'var(--font-elegant)' }}>{interview.company}</h4>
                                            <p className="text-sm text-gray-300">{interview.position}</p>
                                        </div>
                                        <span className="px-2 py-1 bg-purple-600 text-white text-xs rounded-full">{interview.type}</span>
                                    </div>
                                    <div className="flex items-center text-sm text-gray-400">
                                        <Icon name="Clock" size={16} className="mr-2" />
                                        {interview.date} at {interview.time}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Online Assessment Section */}
                    <div className={`${cardClass} p-4 rounded-2xl border-l-4 border-orange-500`}>
                        <h3 className="text-lg font-bold text-orange-400 mb-3 flex items-center" style={{ fontFamily: 'var(--font-modern)' }}>
                            <Icon name="Target" className="mr-2" size={18} /> Online Assessment
                        </h3>
                        <div className="space-y-3">
                            {[
                                { company: 'Google', test: 'Coding Challenge', duration: '90 mins', deadline: '2024-11-18', status: 'Pending' },
                                { company: 'Microsoft', test: 'Technical Assessment', duration: '120 mins', deadline: '2024-11-21', status: 'In Progress' },
                                { company: 'Amazon', test: 'Aptitude + Coding', duration: '150 mins', deadline: '2024-11-24', status: 'Completed' }
                            ].map((assessment, index) => (
                                <div key={index} className="p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition duration-200">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <h4 className="font-semibold text-white" style={{ fontFamily: 'var(--font-elegant)' }}>{assessment.company}</h4>
                                            <p className="text-sm text-gray-300">{assessment.test}</p>
                                        </div>
                                        <span className={`px-2 py-1 text-xs rounded-full ${
                                            assessment.status === 'Completed' ? 'bg-green-600 text-white' :
                                            assessment.status === 'In Progress' ? 'bg-yellow-600 text-white' :
                                            'bg-orange-600 text-white'
                                        }`}>{assessment.status}</span>
                                    </div>
                                    <div className="flex justify-between items-center text-sm text-gray-400">
                                        <Icon name="Clock" size={16} className="mr-2" />
                                        <span>Duration: {assessment.duration}</span>
                                        <span>Due: {assessment.deadline}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Internship Progress Timeline */}
                    <div className={`${cardClass} p-4 rounded-2xl`}>
                        <h3 className="text-lg font-bold text-teal-400 mb-3" style={{ fontFamily: 'var(--font-modern)' }}>Internship Progress Timeline</h3>
                        <div className="flex justify-between items-center text-center relative pt-6 overflow-x-auto">
                            {['Applied', 'Review', 'Started', 'Logbook 50%', 'Final Report'].map((stage, index) => (
                                <div key={stage} className='flex flex-col items-center min-w-[70px]'>
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs z-10 
                                        ${index <= 2 ? 'bg-indigo-600 text-white' : (index === 3 ? 'bg-yellow-500 text-white' : 'bg-gray-500 text-white')}`}>
                                        {index + 1}
                                    </div>
                                    <p className={`mt-1 text-xs font-medium ${subTextColor} break-words`}>{stage}</p>
                                </div>
                            ))}
                             <div className={`absolute top-1/2 h-1 w-[80%] z-0 ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`}>
                                {/* Mock progress line */}
                                <div className="h-full bg-indigo-500" style={{width: '50%'}}></div>
                             </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Mentee Management Component ---
const MenteeManagement = ({ theme }) => {
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

    const mentees = [
        { id: 1, name: 'Sumit Dubey', major: 'B.Tech Computer Science', status: 'Active', progress: 85, lastActivity: '2 hours ago', internship: 'Data Analyst Intern' },
        { id: 2, name: 'Priya Sharma', major: 'B.Tech Electronics', status: 'Active', progress: 72, lastActivity: '1 day ago', internship: 'Frontend Developer' },
        { id: 3, name: 'Vikram K.', major: 'B.Tech Mechanical', status: 'Pending Review', progress: 60, lastActivity: '3 days ago', internship: 'Marketing Assistant' },
        { id: 4, name: 'Anjali R.', major: 'B.Tech Civil', status: 'Completed', progress: 100, lastActivity: '1 week ago', internship: 'UX Designer' },
        { id: 5, name: 'Rajesh M.', major: 'B.Tech IT', status: 'Active', progress: 45, lastActivity: '4 hours ago', internship: 'Backend Developer' },
    ];

    const getStatusColor = (status) => {
        switch (status) {
            case 'Active': return 'bg-green-600 text-white';
            case 'Pending Review': return 'bg-yellow-600 text-white';
            case 'Completed': return 'bg-blue-600 text-white';
            default: return 'bg-gray-600 text-white';
        }
    };

    return (
        <div className="space-y-6 px-4 py-6 md:px-8">
            <div className="text-center mb-8">
                <h2 className={`text-4xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-800'}`} style={{ fontFamily: 'var(--font-heading)' }}>
                    Mentee Management
                </h2>
                <p className={`text-lg ${subTextColor}`}>Monitor and manage all your mentees' progress, assignments, and performance.</p>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className={`${cardClass} p-6 rounded-2xl text-center`}>
                    <div className="text-3xl font-bold text-green-400 mb-2">3</div>
                    <div className="text-sm text-gray-400">Active Mentees</div>
                </div>
                <div className={`${cardClass} p-6 rounded-2xl text-center`}>
                    <div className="text-3xl font-bold text-yellow-400 mb-2">1</div>
                    <div className="text-sm text-gray-400">Pending Review</div>
                </div>
                <div className={`${cardClass} p-6 rounded-2xl text-center`}>
                    <div className="text-3xl font-bold text-blue-400 mb-2">1</div>
                    <div className="text-sm text-gray-400">Completed</div>
                </div>
                <div className={`${cardClass} p-6 rounded-2xl text-center`}>
                    <div className="text-3xl font-bold text-purple-400 mb-2">4.2</div>
                    <div className="text-sm text-gray-400">Avg Rating</div>
                </div>
            </div>

            {/* Mentees List */}
            <div className={`${cardClass} p-6 rounded-2xl`}>
                <h3 className="text-2xl font-bold text-indigo-400 mb-6">All Mentees</h3>
                <div className="space-y-4">
                    {mentees.map((mentee) => (
                        <div key={mentee.id} className={`p-4 rounded-xl border-l-4 border-indigo-500 ${isDark ? 'bg-gray-700' : 'bg-gray-50'} hover:shadow-lg transition duration-300`}>
                            <div className="flex items-center justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center space-x-4">
                                        <div className="w-12 h-12 bg-gradient-to-br from-teal-400 to-indigo-500 rounded-full flex items-center justify-center">
                                            <span className="text-white font-bold text-lg">
                                                {mentee.name.split(' ').map(n => n[0]).join('')}
                                            </span>
                                        </div>
                                        <div>
                                            <h4 className="text-lg font-semibold">{mentee.name}</h4>
                                            <p className="text-sm text-gray-400">{mentee.major}</p>
                                            <p className="text-sm text-gray-500">{mentee.internship}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-4">
                                    <div className="text-right">
                                        <div className="text-sm text-gray-400">Progress</div>
                                        <div className="text-lg font-bold text-indigo-400">{mentee.progress}%</div>
                                    </div>
                                    <div className="text-right">
                                        <div className="text-sm text-gray-400">Last Activity</div>
                                        <div className="text-sm text-gray-500">{mentee.lastActivity}</div>
                                    </div>
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(mentee.status)}`}>
                                        {mentee.status}
                                    </span>
                                    <button className="p-2 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-900/20 rounded-lg transition duration-200">
                                        <Icon name="Users" size={20} />
                                    </button>
                                </div>
                            </div>
                            <div className="mt-3">
                                <div className="w-full bg-gray-600 rounded-full h-2">
                                    <div 
                                        className="bg-gradient-to-r from-indigo-500 to-teal-500 h-2 rounded-full transition-all duration-1000"
                                        style={{ width: `${mentee.progress}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

// --- View: Faculty Mentor Dashboard (Enhanced Sections & Charts) ---
const FacultyDashboard = ({ setCurrentPage, theme }) => {
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';
    
    const stats = [
        { title: 'Total Mentees', value: '42', color: 'text-indigo-400', icon: 'Users', page: 'mentee_analytics' },
        { title: 'Pending Logs', value: '7', color: 'text-[#FFCA28]', icon: 'BookOpen', page: 'mentee_approvals' },
        { title: 'Recommendation Queue', value: '3', color: 'text-[#FF7043]', icon: 'FileText', page: 'reco_queue' },
        { title: 'Credits Approved', value: '123', color: 'text-[#81C784]', icon: 'CheckCircle', page: 'reports' },
    ];

    const ApprovalItem = ({ name, type, status }) => {
        const statusColor = status === 'Log' ? 'bg-blue-600/20 text-blue-400' : 'bg-green-600/20 text-green-400';
        return (
            <div className={`flex justify-between items-center p-3 rounded-lg ${isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50'} transition duration-200`}>
                <div>
                    <p className="font-semibold">{name}</p>
                    <p className={`text-sm italic ${subTextColor}`}>{type} pending review</p>
                </div>
                <span className={`px-3 py-1 text-xs font-semibold rounded-full ${statusColor}`}>{status}</span>
            </div>
        );
    };

    return (
        <div className="w-full px-4 py-6 md:px-8">
            <div className="space-y-6">
                <div className="text-center mb-8">
                    <h2 className={`text-4xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-800'}`} style={{ fontFamily: 'var(--font-modern)' }}>
                        Faculty Mentor Dashboard
                    </h2>
                    <p className={`text-lg ${subTextColor}`} style={{ fontFamily: 'var(--font-elegant)' }}>Monitor mentee progress, ensure NEP compliance, and provide structured learning.</p>
                </div>
                <button onClick={() => setCurrentPage('mentee_approvals')} className={`py-2 px-4 rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] ${isDark ? 'bg-indigo-600 text-white shadow-md' : 'bg-indigo-500 text-white shadow-md'}`}>
                    <Icon name="CheckCircle" className="inline mr-2" /> Quick Approve (7)
                </button>
            </div>

            {/* Top Stat Cards (Reference Image 3) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                {stats.map(stat => (
                    <div key={stat.title} onClick={() => setCurrentPage(stat.page)} className={`${cardClass} p-6 rounded-2xl transition duration-300 transform hover:scale-[1.03] hover:shadow-2xl cursor-pointer border-l-4`} style={{borderColor: stat.color.replace('text-', '#')}}>
                        <div className='flex justify-between items-center'>
                            <h3 className={`text-lg font-bold ${subTextColor}`}>{stat.title}</h3>
                            <Icon name={stat.icon} size={24} className={stat.color} />
                        </div>
                        <p className={`text-4xl font-extrabold mt-2 ${stat.color}`}>{stat.value}</p>
                    </div>
                ))}
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Section 1: Report Status Pie Chart */}
                <div className={`${cardClass} p-6 rounded-2xl`}>
                    <h3 className={`text-xl font-bold mb-4 border-b pb-2 ${isDark ? 'border-gray-700' : 'border-gray-200'} text-teal-400`}>Report Approval Status</h3>
                    <div className='flex items-center justify-around'>
                        <PieChart data={facultyAnalyticsData.reportStatus.map(d => ({ ...d, count: d.count }))} size={150} />
                        <div className='space-y-2 text-sm'>
                            {facultyAnalyticsData.reportStatus.map((item, index) => (
                                <div key={index} className='flex items-center font-medium'>
                                    <span className="h-3 w-3 rounded-full mr-3" style={{ backgroundColor: item.color }}></span>
                                    <span className={subTextColor}>{item.status}</span>
                                    <span className='font-bold ml-2'>{item.count}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Section 2: Quick Actions */}
                <div className={`${cardClass} p-6 rounded-2xl`}>
                    <h3 className={`text-xl font-bold mb-4 border-b pb-2 ${isDark ? 'border-gray-700' : 'border-gray-200'} text-indigo-400`}>Quick Actions & Tools</h3>
                    <div className='space-y-3'>
                        {[
                            { label: 'View All Mentees', icon: 'Users', page: 'view_mentees' },
                            { label: 'Create New Assignment', icon: 'Plus', page: 'add_assignment' },
                            { label: 'Access Analytics', icon: 'BarChart', page: 'mentee_analytics' },
                        ].map((action) => (
                            <button key={action.label} onClick={() => setCurrentPage(action.page)} className={`w-full flex items-center p-3 rounded-lg font-semibold transition duration-300 transform hover:scale-[1.02] active:scale-[0.98] ${isDark ? 'bg-gray-700 hover:bg-gray-600 text-gray-200' : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700'}`}>
                                <Icon name={action.icon} size={20} className="mr-3" />
                                {action.label}
                            </button>
                        ))}
                    </div>
                </div>
                
                {/* Section 3: Pending Queue */}
                <div className={`${cardClass} p-6 rounded-2xl`}>
                    <h3 className={`text-xl font-bold mb-4 border-b pb-2 ${isDark ? 'border-gray-700' : 'border-gray-200'} text-[#FFCA28]`}>Critical Queue (7)</h3>
                    <div className='space-y-3 max-h-48 overflow-y-auto'>
                        <ApprovalItem name="Sumit Dubey" type="Final Report" status="Report" />
                        <ApprovalItem name="Priya Sharma" type="Logbook Entry" status="Log" />
                        <ApprovalItem name="Vikram K." type="Logbook Entry" status="Log" />
                        <ApprovalItem name="Anjali R." type="Recommendation" status="Reco" />
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Employer Dashboard (Dedicated for Full-time Hiring) ---
const EmployerDashboard = ({ theme, setCurrentPage }) => {
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

    const employerStats = [
        { metric: 'Active Job Postings', value: 12, color: '#3b82f6', icon: 'DollarSign' },
        { metric: 'Total Applications', value: 245, color: '#10b981', icon: 'Users' },
        { metric: 'Interviews Scheduled', value: 28, color: '#8b5cf6', icon: 'CheckCircle' },
        { metric: 'Hiring Success Rate', value: 78, color: '#f59e0b', icon: 'Sparkles' },
    ];

    const jobPostings = [
        { id: 1, title: 'Senior Software Engineer', department: 'Engineering', salary: '₹12-18L', applicants: 45, status: 'Active', posted: '2 days ago' },
        { id: 2, title: 'Data Scientist', department: 'Analytics', salary: '₹10-15L', applicants: 32, status: 'Active', posted: '1 week ago' },
        { id: 3, title: 'Product Manager', department: 'Product', salary: '₹15-20L', applicants: 28, status: 'Active', posted: '3 days ago' },
        { id: 4, title: 'UX Designer', department: 'Design', salary: '₹8-12L', applicants: 18, status: 'Closed', posted: '2 weeks ago' },
    ];

    const recentCandidates = [
        { name: 'Sumit Dubey', position: 'Software Engineer', experience: '2 internships', status: 'Interview Scheduled', rating: 4.8, applied: '2 hours ago' },
        { name: 'Priya Sharma', position: 'Data Scientist', experience: '3 internships', status: 'Shortlisted', rating: 4.9, applied: '4 hours ago' },
        { name: 'Vikram K.', position: 'Product Manager', experience: '1 internship', status: 'Under Review', rating: 4.2, applied: '1 day ago' },
        { name: 'Anjali R.', position: 'UX Designer', experience: '2 internships', status: 'Hired', rating: 4.7, applied: '2 days ago' },
    ];

    return (
        <div className="w-full px-4 py-6 md:px-8">
            <div className="space-y-6">
                <div className="text-center mb-8">
                    <h2 className={`text-4xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-800'}`} style={{ fontFamily: 'var(--font-modern)' }}>
                        Employer Dashboard
                    </h2>
                    <p className={`text-lg ${subTextColor}`} style={{ fontFamily: 'var(--font-elegant)' }}>Manage full-time job postings, review candidates, and track your hiring pipeline for NEP-certified graduates.</p>
                </div>

                {/* Key Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {employerStats.map((stat, index) => (
                        <div key={index} className={`${cardClass} p-6 rounded-2xl border-l-4`} style={{ borderLeftColor: stat.color }}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-lg font-semibold" style={{ color: stat.color, fontFamily: 'var(--font-modern)' }}>{stat.metric}</h3>
                                    <p className="text-3xl font-bold mt-2" style={{ fontFamily: 'var(--font-elegant)' }}>{stat.value}{stat.metric.includes('Rate') ? '%' : ''}</p>
                                </div>
                                <Icon name={stat.icon} size={32} style={{ color: stat.color }} />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Main Content - Full Width */}
                <div className="space-y-6">
                    {/* Top Row: Recent Candidates and Quick Actions */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <div className={`${cardClass} p-6 rounded-2xl`}>
                            <h3 className="text-xl font-bold text-blue-400 mb-4" style={{ fontFamily: 'var(--font-modern)' }}>Recent Candidates</h3>
                            <div className="space-y-3">
                                {recentCandidates.map((candidate, index) => (
                                    <div key={index} className="p-3 bg-gray-700 rounded-lg">
                                        <div className="flex justify-between items-start mb-2">
                                            <div>
                                                <p className="font-medium text-sm" style={{ fontFamily: 'var(--font-elegant)' }}>{candidate.name}</p>
                                                <p className="text-xs text-gray-400">{candidate.position}</p>
                                                <p className="text-xs text-gray-500">{candidate.experience}</p>
                                            </div>
                                            <div className="text-right">
                                                <div className="flex items-center text-yellow-400 text-xs mb-1">
                                                    <Icon name="Sparkles" size={12} className="mr-1" />
                                                    {candidate.rating}
                                                </div>
                                                <span className={`text-xs px-2 py-1 rounded-full ${
                                                    candidate.status === 'Interview Scheduled' ? 'bg-blue-600 text-white' :
                                                    candidate.status === 'Shortlisted' ? 'bg-green-600 text-white' :
                                                    candidate.status === 'Under Review' ? 'bg-yellow-600 text-white' :
                                                    'bg-purple-600 text-white'
                                                }`}>
                                                    {candidate.status}
                                                </span>
                                            </div>
                                        </div>
                                        <p className="text-xs text-gray-400">{candidate.applied}</p>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className={`${cardClass} p-6 rounded-2xl`}>
                            <h3 className="text-xl font-bold text-indigo-400 mb-4" style={{ fontFamily: 'var(--font-modern)' }}>Quick Actions</h3>
                            <div className="space-y-3">
                                <button className="w-full p-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition duration-300 flex items-center justify-between">
                                    <span style={{ fontFamily: 'var(--font-elegant)' }}>Post New Job</span>
                                    <Icon name="DollarSign" size={20} />
                                </button>
                                <button className="w-full p-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition duration-300 flex items-center justify-between">
                                    <span style={{ fontFamily: 'var(--font-elegant)' }}>Schedule Interview</span>
                                    <Icon name="CheckCircle" size={20} />
                                </button>
                                <button className="w-full p-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition duration-300 flex items-center justify-between">
                                    <span style={{ fontFamily: 'var(--font-elegant)' }}>View Analytics</span>
                                    <Icon name="BarChart" size={20} />
                                </button>
                            </div>
                        </div>
                    </div>
                    {/* Interview Scheduling Section */}
                    <div className={`${cardClass} p-6 rounded-2xl border-l-4 border-purple-500`}>
                        <h3 className="text-xl font-bold text-purple-400 mb-4 flex items-center" style={{ fontFamily: 'var(--font-modern)' }}>
                            <Icon name="CheckCircle" className="mr-2" size={20} /> Interview Scheduling
                        </h3>
                        <div className="space-y-3">
                            {[
                                { candidate: 'Sumit Dubey', position: 'Software Engineer', date: '2024-11-20', time: '10:00 AM', interviewer: 'John Smith', status: 'Scheduled' },
                                { candidate: 'Priya Sharma', position: 'Data Scientist', date: '2024-11-22', time: '2:30 PM', interviewer: 'Sarah Johnson', status: 'Pending' },
                                { candidate: 'Vikram K.', position: 'Product Manager', date: '2024-11-25', time: '11:00 AM', interviewer: 'Mike Chen', status: 'Completed' }
                            ].map((interview, index) => (
                                <div key={index} className="p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition duration-200">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <h4 className="font-semibold text-white" style={{ fontFamily: 'var(--font-elegant)' }}>{interview.candidate}</h4>
                                            <p className="text-sm text-gray-300">{interview.position}</p>
                                            <p className="text-xs text-gray-400">Interviewer: {interview.interviewer}</p>
                                        </div>
                                        <span className={`px-2 py-1 text-xs rounded-full ${
                                            interview.status === 'Completed' ? 'bg-green-600 text-white' :
                                            interview.status === 'Scheduled' ? 'bg-blue-600 text-white' :
                                            'bg-yellow-600 text-white'
                                        }`}>{interview.status}</span>
                                    </div>
                                    <div className="flex items-center text-sm text-gray-400">
                                        <Icon name="Clock" size={16} className="mr-2" />
                                        {interview.date} at {interview.time}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Assessment Management Section */}
                    <div className={`${cardClass} p-6 rounded-2xl border-l-4 border-orange-500`}>
                        <h3 className="text-xl font-bold text-orange-400 mb-4 flex items-center" style={{ fontFamily: 'var(--font-modern)' }}>
                            <Icon name="Target" className="mr-2" size={20} /> Assessment Management
                        </h3>
                        <div className="space-y-3">
                            {[
                                { candidate: 'Anjali R.', test: 'Technical Coding Test', duration: '90 mins', deadline: '2024-11-18', score: '85%', status: 'Completed' },
                                { candidate: 'Rajesh M.', test: 'System Design Interview', duration: '60 mins', deadline: '2024-11-21', score: 'Pending', status: 'In Progress' },
                                { candidate: 'Sneha P.', test: 'Aptitude Assessment', duration: '45 mins', deadline: '2024-11-24', score: '92%', status: 'Completed' }
                            ].map((assessment, index) => (
                                <div key={index} className="p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition duration-200">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <h4 className="font-semibold text-white" style={{ fontFamily: 'var(--font-elegant)' }}>{assessment.candidate}</h4>
                                            <p className="text-sm text-gray-300">{assessment.test}</p>
                                        </div>
                                        <div className="text-right">
                                            <span className={`px-2 py-1 text-xs rounded-full ${
                                                assessment.status === 'Completed' ? 'bg-green-600 text-white' :
                                                assessment.status === 'In Progress' ? 'bg-yellow-600 text-white' :
                                                'bg-orange-600 text-white'
                                            }`}>{assessment.status}</span>
                                            {assessment.score !== 'Pending' && (
                                                <p className="text-xs text-gray-400 mt-1">Score: {assessment.score}</p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center text-sm text-gray-400">
                                        <span>Duration: {assessment.duration}</span>
                                        <span>Due: {assessment.deadline}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Job Postings */}
                    <div className={`${cardClass} p-6 rounded-2xl`}>
                        <h3 className="text-xl font-bold text-green-400 mb-4" style={{ fontFamily: 'var(--font-modern)' }}>Active Job Postings</h3>
                        <div className="space-y-3">
                            {jobPostings.map((job) => (
                                <div key={job.id} className="p-4 bg-gray-700 rounded-lg">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <h4 className="font-semibold text-sm">{job.title}</h4>
                                            <p className="text-xs text-gray-400">{job.department}</p>
                                        </div>
                                        <div className="text-right">
                                            <span className={`text-xs px-2 py-1 rounded-full ${
                                                job.status === 'Active' ? 'bg-green-600 text-white' : 'bg-gray-600 text-white'
                                            }`}>
                                                {job.status}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center text-xs text-gray-400">
                                        <span>{job.applicants} applications</span>
                                        <span className="font-semibold text-teal-400">{job.salary}</span>
                                        <span>{job.posted}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Hiring Analytics */}
                    <div className={`${cardClass} p-6 rounded-2xl`}>
                        <h3 className="text-xl font-bold text-purple-400 mb-4">Hiring Analytics</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <h4 className="font-semibold text-sm mb-3">Application Sources</h4>
                                <PieChart 
                                    data={[
                                        { name: 'NEP Internships', count: 45, color: '#10b981' },
                                        { name: 'Campus Placements', count: 32, color: '#3b82f6' },
                                        { name: 'Referrals', count: 18, color: '#8b5cf6' },
                                        { name: 'Direct Applications', count: 25, color: '#f59e0b' },
                                    ]} 
                                    size={150}
                                    showLegend={false}
                                />
                            </div>
                            <div>
                                <h4 className="font-semibold text-sm mb-3">Hiring Trends (Last 6 Months)</h4>
                                <div className="space-y-2">
                                    {['Jan: 5 hired', 'Feb: 8 hired', 'Mar: 12 hired', 'Apr: 15 hired', 'May: 18 hired', 'Jun: 22 hired'].map((trend, index) => (
                                        <div key={index} className="flex justify-between text-xs">
                                            <span>{trend.split(':')[0]}</span>
                                            <span className="text-indigo-400">{trend.split(':')[1]}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- Industry Dashboard (Dedicated for Internship Management) ---
const IndustryDashboard = ({ theme, setCurrentPage, currentRole }) => {
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

    const industryStats = [
        { metric: 'Active Internships', value: 7, color: '#3b82f6', icon: 'Monitor' },
        { metric: 'Total Applicants', value: 85, color: '#10b981', icon: 'Users' },
        { metric: 'Hired Interns', value: 23, color: '#8b5cf6', icon: 'CheckCircle' },
        { metric: 'Partnership Score', value: 4.8, color: '#f59e0b', icon: 'Sparkles' },
    ];

    const internshipOpenings = [
        { id: 1, title: 'Data Analyst Intern', department: 'Analytics', duration: '6 months', credits: 6, applicants: 25, status: 'Active', posted: '3 days ago' },
        { id: 2, title: 'Frontend Developer Intern', department: 'Engineering', duration: '4 months', credits: 4, applicants: 18, status: 'Active', posted: '1 week ago' },
        { id: 3, title: 'Marketing Assistant Intern', department: 'Marketing', duration: '3 months', credits: 3, applicants: 12, status: 'Active', posted: '5 days ago' },
        { id: 4, title: 'UX Design Intern', department: 'Design', duration: '5 months', credits: 5, applicants: 15, status: 'Closed', posted: '2 weeks ago' },
    ];

    const recentApplications = [
        { student: 'Sumit Dubey', position: 'Data Analyst Intern', status: 'Under Review', applied: '2 hours ago', college: 'IIT Delhi' },
        { student: 'Priya Sharma', position: 'Frontend Developer', status: 'Interview Scheduled', applied: '4 hours ago', college: 'NIT Trichy' },
        { student: 'Vikram K.', position: 'Marketing Assistant', status: 'Shortlisted', applied: '1 day ago', college: 'BITS Pilani' },
        { student: 'Anjali R.', position: 'Data Analyst Intern', status: 'Rejected', applied: '2 days ago', college: 'IIIT Hyderabad' },
    ];

    const partnershipData = [
        { college: 'IIT Delhi', students: 15, success: 85, color: '#3b82f6' },
        { college: 'NIT Trichy', students: 12, success: 78, color: '#10b981' },
        { college: 'BITS Pilani', students: 8, success: 92, color: '#8b5cf6' },
        { college: 'IIIT Hyderabad', students: 10, success: 88, color: '#f59e0b' },
    ];
    return (
        <div className="w-full px-4 py-6 md:px-8">
            <div className="space-y-6">
                <div className="text-center mb-8">
                    <h2 className={`text-4xl font-bold mb-4 ${isDark ? 'text-white' : 'text-gray-800'}`} style={{ fontFamily: 'var(--font-modern)' }}>
                        Industry Partner Dashboard
                    </h2>
                    <p className={`text-lg ${subTextColor}`} style={{ fontFamily: 'var(--font-elegant)' }}>Manage internship programs, review applications, and build partnerships with educational institutions for NEP compliance.</p>
                </div>

                {/* Key Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    {industryStats.map((stat, index) => (
                        <div key={index} className={`${cardClass} p-6 rounded-2xl border-l-4`} style={{ borderLeftColor: stat.color }}>
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-lg font-semibold" style={{ color: stat.color, fontFamily: 'var(--font-modern)' }}>{stat.metric}</h3>
                                    <p className="text-3xl font-bold mt-2" style={{ fontFamily: 'var(--font-elegant)' }}>{stat.value}{stat.metric.includes('Score') ? '/5' : ''}</p>
                                </div>
                                <Icon name={stat.icon} size={32} style={{ color: stat.color }} />
                            </div>
                        </div>
                    ))}
                </div>

                {/* Main Content - Full Width */}
                <div className="space-y-6">
                    {/* Recent Applications */}
                    <div className="space-y-6">
                    <div className={`${cardClass} p-6 rounded-2xl`}>
                        <h3 className="text-xl font-bold text-blue-400 mb-4">Recent Applications</h3>
                        <div className="space-y-3">
                            {recentApplications.map((application, index) => (
                                <div key={index} className="p-3 bg-gray-700 rounded-lg">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <p className="font-medium text-sm">{application.student}</p>
                                            <p className="text-xs text-gray-400">{application.position}</p>
                                            <p className="text-xs text-gray-500">{application.college}</p>
                                        </div>
                                        <span className={`text-xs px-2 py-1 rounded-full ${
                                            application.status === 'Under Review' ? 'bg-yellow-600 text-white' :
                                            application.status === 'Interview Scheduled' ? 'bg-blue-600 text-white' :
                                            application.status === 'Shortlisted' ? 'bg-green-600 text-white' :
                                            'bg-red-600 text-white'
                                        }`}>
                                            {application.status}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-400">{application.applied}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className={`${cardClass} p-6 rounded-2xl`}>
                        <h3 className="text-xl font-bold text-indigo-400 mb-4">Quick Actions</h3>
                        <div className="space-y-3">
                            <button className="w-full p-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition duration-300 flex items-center justify-between">
                                <span>Post New Internship</span>
                                <Icon name="Plus" size={20} />
                            </button>
                            <button className="w-full p-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700 transition duration-300 flex items-center justify-between">
                                <span>Review Applications</span>
                                <Icon name="Users" size={20} />
                            </button>
                            <button className="w-full p-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition duration-300 flex items-center justify-between">
                                <span>View Analytics</span>
                                <Icon name="BarChart" size={20} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Internship Management & Analytics */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Internship Openings */}
                    <div className={`${cardClass} p-6 rounded-2xl`}>
                        <h3 className="text-xl font-bold text-green-400 mb-4">Active Internship Openings</h3>
                        <div className="space-y-3">
                            {internshipOpenings.map((internship) => (
                                <div key={internship.id} className="p-4 bg-gray-700 rounded-lg">
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <h4 className="font-semibold text-sm">{internship.title}</h4>
                                            <p className="text-xs text-gray-400">{internship.department}</p>
                                        </div>
                                        <div className="text-right">
                                            <span className={`text-xs px-2 py-1 rounded-full ${
                                                internship.status === 'Active' ? 'bg-green-600 text-white' : 'bg-gray-600 text-white'
                                            }`}>
                                                {internship.status}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex justify-between items-center text-xs text-gray-400">
                                        <span>{internship.applicants} applicants</span>
                                        <span className="font-semibold text-teal-400">{internship.credits} credits</span>
                                        <span>{internship.duration}</span>
                                        <span>{internship.posted}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Partnership Performance */}
                    <div className={`${cardClass} p-6 rounded-2xl`}>
                        <h3 className="text-xl font-bold text-purple-400 mb-4">College Partnership Performance</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {partnershipData.map((partnership, index) => (
                                <div key={index} className="p-4 bg-gray-700 rounded-lg">
                                    <h4 className="font-semibold text-sm mb-2">{partnership.college}</h4>
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-xs">
                                            <span>Students: {partnership.students}</span>
                                            <span>Success: {partnership.success}%</span>
                                        </div>
                                        <div className="w-full bg-gray-600 rounded-full h-1">
                                            <div 
                                                className="h-1 rounded-full"
                                                style={{ 
                                                    width: `${partnership.success}%`,
                                                    backgroundColor: partnership.color
                                                }}
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Application Analytics */}
                    <div className={`${cardClass} p-6 rounded-2xl`}>
                        <h3 className="text-xl font-bold text-orange-400 mb-4">Application Analytics</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <h4 className="font-semibold text-sm mb-3">Application Status</h4>
                                <PieChart 
                                    data={[
                                        { name: 'Under Review', count: 25, color: '#f59e0b' },
                                        { name: 'Shortlisted', count: 15, color: '#3b82f6' },
                                        { name: 'Interview Scheduled', count: 8, color: '#8b5cf6' },
                                        { name: 'Hired', count: 12, color: '#10b981' },
                                        { name: 'Rejected', count: 25, color: '#ef4444' },
                                    ]} 
                                    size={150}
                                    showLegend={false}
                                />
                            </div>
                            <div>
                                <h4 className="font-semibold text-sm mb-3">Skill Demand Analysis</h4>
                                <div className="space-y-2">
                                    {['JavaScript: 95%', 'Python: 88%', 'React.js: 82%', 'Data Analysis: 90%'].map((skill, index) => (
                                        <div key={index} className="flex justify-between text-xs">
                                            <span>{skill.split(':')[0]}</span>
                                            <span className="text-indigo-400">{skill.split(':')[1]}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                </div>
            </div>
        </div>
    );
};

// --- View: Profile Management (Theme corrected) ---
const ProfileManagement = ({ userData, setUserData, theme }) => {
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';
    
    const handleSkillToggle = (skillId) => {
        const updatedSkills = userData.enrolledSkills.includes(skillId)
            ? userData.enrolledSkills.filter(id => id !== skillId)
            : [...userData.enrolledSkills, skillId];
        
        setUserData(prev => ({ ...prev, enrolledSkills: updatedSkills }));
        storage.set('nepUser', { ...userData, enrolledSkills: updatedSkills });
    };

    return (
        <div className="space-y-6 px-4 py-6 md:px-8">
            <h2 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>Personalized Profile Management</h2>
            <p className={subTextColor}>Build your professional profile, showcase your skills, and manage recruiter-ready documents.</p>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Section 1: Core Info & Resume */}
                <div className={`${cardClass} p-6 rounded-2xl space-y-4 lg:col-span-1`}>
                    <h3 className="text-xl font-bold text-indigo-400">Core Information</h3>
                    <p className={subTextColor}>Name: {userData.name}</p>
                    <p className={subTextColor}>Major: {userData.major}</p>
                    
                    <h3 className="text-xl font-bold text-teal-400 mt-4">Resume/CV</h3>
                    <p className={subTextColor}>Current File: <span className="font-medium text-teal-400">{userData.resumeFile}</span></p>
                    <button className="w-full py-2 bg-teal-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95]">
                        Upload New Resume
                    </button>
                </div>
                
                {/* Section 2: Skills Management */}
                <div className={`${cardClass} p-6 rounded-2xl space-y-4 lg:col-span-2`}>
                    <h3 className="text-xl font-bold text-indigo-400">Skill Inventory</h3>
                    <p className={subTextColor}>Select all skills you currently possess or are actively learning.</p>
                    <div className="flex flex-wrap gap-3">
                        {initialSkills.map(skill => (
                            <button
                                key={skill.id}
                                onClick={() => handleSkillToggle(skill.id)}
                                className={`px-4 py-2 rounded-full font-medium text-sm transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] ${
                                    userData.enrolledSkills.includes(skill.id)
                                        ? 'bg-[#5E35B1] text-white shadow-md shadow-[#5E35B1]/50'
                                        : `${isDark ? 'bg-gray-700 text-gray-300 hover:bg-gray-600' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`
                                }`}
                            >
                                {skill.name}
                                {userData.enrolledSkills.includes(skill.id) ? ' (Added)' : ' (Add)'}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Section 3: AI Generated Documents History */}
                <div className={`${cardClass} p-6 rounded-2xl space-y-4 lg:col-span-3`}>
                    <h3 className="text-xl font-bold text-teal-400">AI Documents History</h3>
                    <p className={subTextColor}>Quick access to your professionally drafted cover letters and task refinements.</p>
                    
                    {(Array.isArray(userData.coverLetterHistory) ? userData.coverLetterHistory : []).slice().reverse().map((item, index) => (
                        <div key={index} className={`p-4 rounded-lg border border-teal-700/50 ${isDark ? 'bg-gray-800' : 'bg-teal-50'}`}>
                            <p className="font-semibold text-teal-400">{item.internshipTitle}</p>
                            <p className="text-xs italic mt-1">{new Date(item.timestamp).toLocaleString()}</p>
                            <div className={`mt-2 p-2 rounded text-sm overflow-hidden whitespace-pre-wrap ${subTextColor}`}>{item.draft.substring(0, 150)}...</div>
                            <button className="text-indigo-400 hover:underline text-sm mt-1">View Full Draft</button>
                        </div>
                    ))}
                    {(Array.isArray(userData.coverLetterHistory) ? userData.coverLetterHistory : []).length === 0 && (
                        <p className="italic text-sm text-gray-500">No AI-generated documents saved yet. Apply for an internship to start!</p>
                    )}
                </div>
            </div>
        </div>
    );
};


// --- View: Internship Portal ---
const InternshipCard = ({ internship, handleApply, handleGenerateLetter, isGenerating, theme }) => {
    const isApplied = internship.applied;
    const statusColor = internship.status === 'Open' ? 'bg-[#81C784] text-gray-900' : 'bg-[#E57373] text-gray-900';
    
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl border border-gray-700' : 'bg-white text-gray-800 shadow-xl border border-gray-200';
    const tagClass = isDark ? 'bg-indigo-900/50 text-indigo-300' : 'bg-indigo-100 text-indigo-700';
    const iconColor = isDark ? 'text-teal-400' : 'text-indigo-600';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

    return (
        <div className={`${cardClass} p-6 rounded-2xl flex flex-col justify-between transition duration-300 transform hover:scale-[1.03] hover:shadow-2xl border animate-fade-in-up`}>
          <div>
            <div className="flex justify-between items-start mb-3">
              <h3 className="text-xl font-bold leading-snug">{internship.title}</h3>
              <span className={`text-xs font-semibold px-3 py-1 rounded-full ${statusColor}`}>
                {internship.status}
              </span>
            </div>
            <p className="text-base text-teal-400 font-semibold mb-3">{internship.company}</p>
            <div className="flex flex-wrap gap-3 text-sm mb-4">
                <span className={`flex items-center font-medium ${subTextColor}`}><Icon name="Monitor" size={16} className={`mr-1 ${iconColor}`} /> {internship.domain}</span>
                <span className={`flex items-center font-bold text-[#FF7043]`}><Icon name="DollarSign" size={16} className={`ml-2 mr-1 text-[#FF7043]`} /> {internship.salary}</span>
            </div>
            <p className={`text-sm mb-4 line-clamp-2 ${subTextColor}`}>{internship.description}</p>
            <div className="flex flex-wrap gap-2 mb-4">
              <p className={`text-xs font-semibold ${subTextColor} w-full`}>Required Skills:</p>
              {internship.requiredSkills.map(skillId => {
                const skill = initialSkills.find(s => s.id === skillId);
                return (
                  <span key={skillId} className={`text-xs px-3 py-1 rounded-full ${tagClass}`}>
                    {skill?.name.split('/')[0].trim()}
                  </span>
                );
              })}
            </div>
          </div>
    
          <div className="mt-4 space-y-2">
            {/* Gemini Feature 1: Cover Letter Generator */}
            <button
              onClick={() => handleGenerateLetter(internship)}
              disabled={isGenerating}
              className={`w-full py-2 rounded-full text-white font-semibold transition duration-300 ease-in-out transform hover:scale-[1.05] active:scale-[0.95] ${
                isGenerating ? 'bg-indigo-300 cursor-wait' : 'bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-400/50 hover:shadow-lg'
              }`}
            >
              {isGenerating ? <Icon name="Loader" size={18} className="inline mr-2" /> : <Icon name="Sparkles" size={18} className="inline mr-1" />}
              {isGenerating ? 'Drafting...' : '✨ AI Cover Letter'}
            </button>
    
            <button
              onClick={() => handleApply(internship.id)}
              disabled={isApplied || internship.status !== 'Open'}
              className={`w-full py-2 rounded-full text-white font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] ${
                isApplied
                  ? 'bg-gray-500 cursor-not-allowed'
                  : internship.status === 'Open'
                  ? 'bg-teal-600 hover:bg-teal-700 shadow-md hover:shadow-lg'
                  : 'bg-red-500 cursor-not-allowed'
              }`}
            >
              {isApplied ? 'Applied' : internship.status === 'Open' ? 'Apply Now' : 'Closed'}
            </button>
          </div>
        </div>
      );
};

const InternshipPortal = ({ internships, setInternships, userData, setUserData, theme }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDomain, setFilterDomain] = useState('All Domains');
  const [isGenerating, setIsGenerating] = useState(false);
  const [coverLetter, setCoverLetter] = useState(null);
  const [showModal, setShowModal] = useState(false);
  
  const isDark = theme === 'dark';
  const filterPanelClass = isDark ? 'bg-[#132A46] shadow-2xl' : 'bg-white shadow-lg border border-gray-200';
  const inputClass = isDark 
    ? 'bg-gray-700 border-gray-600 text-white focus:ring-teal-400 focus:border-teal-400' 
    : 'bg-white border-gray-300 text-gray-800 focus:ring-teal-500 focus:border-teal-500';

  // Gemini Feature 1 implementation
  const handleGenerateLetter = async (internship) => {
    setIsGenerating(true);
    setCoverLetter(null);
    setShowModal(true);

    const enrolledSkillsNames = userData.enrolledSkills.map(id => initialSkills.find(s => s.id === id)?.name).join(', ');
    const requiredSkillsNames = internship.requiredSkills.map(id => initialSkills.find(s => s.id === id)?.name).join(', ');

    const systemPrompt = "You are a professional career advisor specializing in the New Education Policy (NEP) 2020. Your task is to write a concise, compelling cover letter draft. Ensure the tone is enthusiastic yet formal, and directly connects the student's skills and major to the internship's requirements. The letter should be exactly 5 paragraphs. Start with 'Dear Hiring Manager,' and end with 'Sincerely,'.";
    const userQuery = `Draft a cover letter for me. My name: ${userData.name}, My Major: ${userData.major}, My Focus Skills: ${enrolledSkillsNames}. I am applying for the internship: "${internship.title}" at "${internship.company}". The internship requires skills in: ${requiredSkillsNames}. The letter should be formatted in simple paragraphs, suitable for immediate copying.`;

    const generatedText = await generateGeminiContent(userQuery, systemPrompt);
    setCoverLetter(generatedText);
    setIsGenerating(false);

    // Save to profile history
    const historyEntry = {
        internshipTitle: internship.title,
        draft: generatedText,
        timestamp: Date.now()
    };
    const updatedHistory = [...userData.coverLetterHistory, historyEntry];
    setUserData(prev => ({ ...prev, coverLetterHistory: updatedHistory }));
    storage.set('nepUser', { ...userData, coverLetterHistory: updatedHistory });
  };
  
  const handleApply = (id) => {
    const updatedInternships = internships.map(i =>
        i.id === id ? { ...i, applied: true } : i
    );
    setInternships(updatedInternships);
    storage.set('nepInternships', updatedInternships);
  };


  const filteredInternships = useMemo(() => {
    return internships.filter(internship => {
      const matchesSearch = internship.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            internship.company.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesDomain = filterDomain === 'All Domains' || internship.domain === filterDomain;

      return matchesSearch && matchesDomain;
    });
  }, [internships, searchTerm, filterDomain]);

  const CoverLetterModal = () => {
    if (!showModal) return null;

    return (
      <div className="fixed inset-0 bg-gray-900 bg-opacity-80 flex items-center justify-center p-4 z-50 animate-fade-in">
        <div className={`${isDark ? 'bg-[#1e293b]' : 'bg-white'} rounded-xl shadow-2xl w-full max-w-lg p-6 space-y-4 ${isDark ? 'text-gray-100' : 'text-gray-800'}`}>
          <h3 className="text-2xl font-bold text-teal-400 flex items-center">
            <Icon name="Sparkles" size={24} className="mr-2" /> Cover Letter Draft
          </h3>
          <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>Review, copy, and edit this personalized draft before submitting your application.</p>
          <div className="h-72 overflow-y-auto p-4 bg-gray-700 rounded-lg border border-gray-600 text-sm whitespace-pre-wrap">
            {isGenerating ? (
              <div className="flex flex-col items-center justify-center h-full text-teal-400">
                <Icon name="Loader" size={32} />
                <p className="mt-3">Generating personalized letter...</p>
              </div>
            ) : (
              coverLetter || "No letter generated. Try again."
            )}
          </div>
          <button
            onClick={() => setShowModal(false)}
            className="w-full py-2 bg-teal-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.03] active:scale-[0.98]"
          >
            Close & Copy
          </button>
        </div>
      </div>
    );
  };

  const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';
  
  return (
    <div className="space-y-6 px-4 py-6 md:px-8">
      <h2 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>Internship Portal</h2>
      <p className={subTextColor}>Filter openings by **Domain** to align your NEP placement with your major and interests.</p>

      {/* Search and Filter Area */}
      <div className={`${filterPanelClass} p-5 rounded-xl grid grid-cols-1 md:grid-cols-3 gap-4`}>
        <input
          type="text"
          placeholder="Search Title, Company, or Salary..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={`md:col-span-2 p-3 border rounded-lg transition duration-200 ${inputClass}`}
        />
        <select
          value={filterDomain}
          onChange={(e) => setFilterDomain(e.target.value)}
          className={`p-3 border rounded-lg appearance-none transition duration-200 ${inputClass}`}
        >
          {internshipDomains.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {/* Internship Listings */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredInternships.length > 0 ? (
            filteredInternships.map(internship => (
              <InternshipCard
                key={internship.id}
                internship={internship}
                handleApply={handleApply}
                handleGenerateLetter={handleGenerateLetter}
                isGenerating={isGenerating && showModal && coverLetter === null}
                theme={theme}
              />
            ))
        ) : (
            <div className={`col-span-full text-center p-10 rounded-xl ${isDark ? 'bg-gray-700 text-gray-400' : 'bg-gray-100 text-gray-500'}`}>
                <p className="text-xl">No internships found matching your criteria.</p>
            </div>
        )}
      </div>
      <CoverLetterModal />
    </div>
  );
};


{/* --- Placeholder Views (For Runnable Code) --- */}
const MenteeApprovals = ({ theme }) => {
    const approvals = [
        { id: 1, name: 'Sumit Dubey', type: 'Final Report', status: 'Pending', date: 'Oct 25', action: 'Review' },
        { id: 2, name: 'Vikram K.', type: 'Logbook Entry', status: 'Pending', date: 'Oct 24', action: 'Review' },
        { id: 3, name: 'Anjali R.', type: 'Logbook Entry', status: 'Approved', date: 'Oct 23', action: 'View' },
    ];
    
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
    const tableHeaderClass = isDark ? 'bg-gray-800 text-gray-400' : 'bg-gray-50 text-gray-500';
    const tableRowClass = isDark ? 'hover:bg-gray-700' : 'hover:bg-gray-50';
    const tableTextClass = isDark ? 'text-gray-300' : 'text-gray-900';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

    return (
        <div className="space-y-6 px-4 py-6 md:px-8">
            <h2 className={`text-3xl font-bold ${isDark ? 'text-indigo-400' : 'text-indigo-600'}`}>Mentee Approvals Queue</h2>
            <p className={subTextColor}>Approve logs and final reports to ensure students meet NEP's experiential learning criteria.</p>
            
            <div className={cardClass + " p-6 rounded-2xl overflow-x-auto"}>
                <table className="min-w-full divide-y divide-gray-700">
                    <thead className={tableHeaderClass}>
                        <tr>
                            {['Mentee', 'Document Type', 'Status', 'Date', 'Actions'].map((h) => (
                                <th key={h} className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className={isDark ? 'divide-y divide-gray-700' : 'divide-y divide-gray-200'}>
                        {approvals.map((item) => (
                            <tr key={item.id} className={tableRowClass}>
                                <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${tableTextClass}`}>{item.name}</td>
                                <td className={`px-6 py-4 whitespace-nowrap text-sm ${subTextColor}`}>{item.type}</td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                    <span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${item.status === 'Pending' ? 'bg-yellow-800/50 text-yellow-100' : 'bg-green-800/50 text-green-100'}`}>
                                        {item.status}
                                    </span>
                                </td>
                                <td className={`px-6 py-4 whitespace-nowrap text-sm ${subTextColor}`}>{item.date}</td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                    <button className="text-indigo-400 hover:text-indigo-300 font-medium transition duration-300 transform hover:scale-105 active:scale-90">{item.action}</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

{/* Placeholder for Mentee Analytics */}
const MenteeAnalytics = ({ theme }) => {
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';
    
    return (
        <div className="space-y-6 px-4 py-6 md:px-8">
            <h2 className={`text-3xl font-bold ${isDark ? 'text-teal-400' : 'text-teal-600'}`}>Mentee Performance Analytics</h2>
            <p className={subTextColor}>Track performance and intervention points using real-time data from logbooks and reports.</p>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className={`${cardClass} p-6 rounded-2xl lg:col-span-2`}>
                    <h3 className={`text-xl font-bold mb-4 border-b pb-2 ${isDark ? 'border-gray-700' : 'border-gray-200'} text-indigo-400`}>Overall Performance Distribution</h3>
                    <div className='flex items-center justify-around'>
                        <PieChart data={facultyAnalyticsData.menteePerformance.map(d => ({ ...d, count: d.count }))} size={180} />
                        <div className='space-y-2 text-sm'>
                            {facultyAnalyticsData.menteePerformance.map((item, index) => (
                                <div key={index} className='flex items-center font-medium'>
                                    <span className="h-3 w-3 rounded-full mr-3" style={{ backgroundColor: item.color }}></span>
                                    <span className={subTextColor}>{item.status}</span>
                                    <span className='font-bold ml-2'>{item.count}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className={`${cardClass} p-6 rounded-2xl`}>
                     <h3 className={`text-xl font-bold mb-4 border-b pb-2 ${isDark ? 'border-gray-700' : 'border-gray-200'} text-[#FF7043]`}>Intervention Needed (2)</h3>
                     <div className='space-y-3'>
                        <p className={`${subTextColor}`}>**Sandeep M.** - Low logbook frequency.</p>
                        <p className={`${subTextColor}`}>**Deepika P.** - Poor rating on skill 'AI/ML'.</p>
                        <button className="w-full py-2 bg-red-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] text-sm mt-3">
                            <Icon name="Bell" size={16} className="inline mr-2" /> Send Alert
                        </button>
                     </div>
                </div>
            </div>
        </div>
    )
}

const AddAssignment = ({ theme }) => {
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
    const inputClass = isDark 
        ? 'bg-gray-700 border-gray-600 text-white focus:ring-teal-400 focus:border-teal-400' 
        : 'bg-white border-gray-300 text-gray-800 focus:ring-teal-500 focus:border-teal-500';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

    return (
        <div className="space-y-6 px-4 py-6 md:px-8">
            <h2 className={`text-3xl font-bold ${isDark ? 'text-teal-400' : 'text-teal-600'}`}>Assignments & Documentation Management</h2>
            <p className={subTextColor}>Manage credit-bearing assignments and access institutional resources.</p>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className={cardClass + " p-6 rounded-2xl space-y-4"}>
                    <h3 className="text-xl font-bold text-indigo-400">Create New Credit Assignment</h3>
                    <label className="block"><span className={subTextColor}>Assignment Title</span>
                        <input type="text" placeholder="e.g., Q3 Market Analysis Report" className={`mt-1 block w-full p-3 border rounded-lg ${inputClass}`} />
                    </label>
                    <label className="block"><span className={subTextColor}>Associated Internship Domain</span>
                        <select className={`mt-1 block w-full p-3 border rounded-lg ${inputClass}`}>
                            {internshipDomains.slice(1).map(d => <option key={d}>{d}</option>)}
                        </select>
                    </label>
                    <label className="block"><span className={subTextColor}>Credit Weight (1-4)</span>
                        <input type="number" min="1" max="4" defaultValue="2" className={`mt-1 block w-full p-3 border rounded-lg ${inputClass}`} />
                    </label>
                    <button
                        className="w-full py-3 bg-teal-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] shadow-md hover:shadow-lg"
                    >
                        Publish Assignment
                        
                    </button>
                </div>
                <div className={cardClass + " p-6 rounded-2xl space-y-4"}>
                    <h3 className="text-xl font-bold text-teal-400">Institutional Documents</h3>
                    <ul className='space-y-2'>
                        <li className={`${subTextColor} flex items-center`}><Icon name="FileText" size={16} className='mr-2 text-indigo-400'/> NEP Internship Guidelines 2024 (PDF)</li>
                        <li className={`${subTextColor} flex items-center`}><Icon name="FileText" size={16} className='mr-2 text-indigo-400'/> Mentor Handbook V1.1</li>
                        <li className={`${subTextColor} flex items-center`}><Icon name="FileText" size={16} className='mr-2 text-indigo-400'/> Report Evaluation Rubric</li>
                    </ul>
                    <button className="w-full py-2 bg-indigo-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] text-sm mt-3">
                        <Icon name="BookOpen" size={16} className="inline mr-2" /> View All Resources
                    </button>
                </div>
            </div>
        </div>
    );
};


const InternHistory = ({ theme }) => {
    const isDark = theme === 'dark';
    const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
    const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

    return (
        <div className="space-y-6 px-4 py-6 md:px-8">
            <h2 className={`text-3xl font-bold ${isDark ? 'text-teal-400' : 'text-teal-600'}`}>Internship History & MoU Management</h2>
            <p className={subTextColor}>Review past collaboration successes and manage official tie-up documents.</p>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className={cardClass + " p-6 rounded-2xl space-y-4"}>
                    <h3 className="text-xl font-bold text-indigo-400">Past Intern Feedback</h3>
                    <p className={`${subTextColor}`}>Average Rating: 4.6/5.0</p>
                    <ul className='space-y-2'>
                        <li className={`${subTextColor}`}>- **Priya S.**: Strong analytical skills. (Hired)</li>
                        <li className={`${subTextColor}`}>- **Rahul K.**: Excellent communication. (Hired)</li>
                        <li className={`${subTextColor}`}>- **Vikram P.**: Needs database experience. (Not Hired)</li>
                    </ul>
                    <button className="w-full py-2 bg-indigo-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] text-sm mt-3">
                        View All Performance Reviews
                    </button>
                </div>
                <div className={cardClass + " p-6 rounded-2xl space-y-4"}>
                    <h3 className="text-xl font-bold text-teal-400">MoU & Contract Status</h3>
                    <p className={`${subTextColor}`}>**Innovate Solutions**: Active (Expires Dec 2025)</p>
                    <p className={`${subTextColor}`}>**AI Nexus Lab**: Active (Expires Mar 2026)</p>
                    <button className="w-full py-2 bg-teal-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] text-sm mt-3">
                        <Icon name="FileText" size={16} className="inline mr-2" /> Download MoU Documents
                    </button>
                </div>
            </div>
        </div>
    )
}

{/* Logbook View */}
const Logbook = ({ userData, setUserData, currentInternship, theme }) => {
  const [logEntry, setLogEntry] = useState({ date: new Date().toISOString().substring(0, 10), hours: 8, tasks: '' });
  const [generatedReport, setGeneratedReport] = useState('');
  const [message, setMessage] = useState('');
  const [isExpanding, setIsExpanding] = useState(false);
  
  const isDark = theme === 'dark';
  const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
  const inputClass = isDark 
    ? 'bg-gray-700 border-gray-600 text-white focus:ring-indigo-400 focus:border-indigo-400' 
    : 'bg-white border-gray-300 text-gray-800 focus:ring-indigo-500 focus:border-indigo-500';
  const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

  // Gemini Feature 2 implementation
  const handleTaskRefine = async () => {
    if (!logEntry.tasks.trim()) {
        setMessage('Please enter a task summary before refining.');
        return;
    }
    setIsExpanding(true);

    const systemPrompt = "You are a professional mentorship bot. Take the user's brief daily log entry (a few words) and expand it into a detailed, professional, and reflective paragraph (70 words max). The revised entry must demonstrate analytical thinking and practical application of knowledge, suitable for a credit-bearing internship logbook. Do not include salutations or markdown formatting, just the refined paragraph. Use sophisticated, high-impact vocabulary.";
    const userQuery = `Refine this log entry for a student in "${userData.major}" working on "${currentInternship.title}" at "${currentInternship.company}": "${logEntry.tasks}"`;

    const generatedText = await generateGeminiContent(userQuery, systemPrompt);
    setLogEntry(prev => ({ ...prev, tasks: generatedText }));
    setIsExpanding(false);
    setMessage('Task successfully refined by AI for professional review!');
  };

  const handleLogChange = (e) => {
    const { name, value } = e.target;
    setLogEntry(prev => ({ ...prev, [name]: name === 'hours' ? parseInt(value) || 0 : value }));
  };

  const handleLogSubmit = () => {
    if (!logEntry.tasks || logEntry.hours <= 0) {
      setMessage('Please enter tasks and valid hours.');
      return;
    }

    const newLog = { ...logEntry, id: Date.now(), internshipTitle: currentInternship.title, status: 'Pending' };
    const updatedLogbook = [...userData.logbook, newLog];

    setUserData(prev => ({ ...prev, logbook: updatedLogbook }));
    storage.set('nepUser', { ...userData, logbook: updatedLogbook });
    
    setLogEntry({ date: new Date().toISOString().substring(0, 10), hours: 8, tasks: '' });
    setMessage('Daily log entry submitted successfully for review!');
  };

  const generateReport = () => {
    if (userData.logbook.length === 0) {
        setMessage('Cannot generate report: No log entries found.');
        setGeneratedReport('No log entries to compile.');
        return;
    }

    let reportText = `## Internship Final Report: NEP Semester 5\n\n**Student:** ${userData.name}\n**Internship:** ${currentInternship.title} at ${currentInternship.company}\n**Duration:** ${currentInternship.duration}\n\n--- \n\n### Daily Log Summary\n\n`;

    userData.logbook.forEach((log, index) => {
        reportText += `**Day ${index + 1}** (${log.date}, ${log.hours} Hours)\n- Tasks: ${log.tasks}\n`;
    });

    reportText += `\n--- \n\n### Reflection & Learning Outcomes\n\n[This section, compiled from detailed log entries (often AI-refined), fulfills the core NEP requirement for reflective, experiential learning evidence.]\n`;

    setGeneratedReport(reportText);
    setMessage('Final report draft generated successfully!');
  };


  return (
    <div className="space-y-6 px-4 py-6 md:px-8">
      <h2 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>Application Logbook & Report</h2>
      <p className={subTextColor}>Use the AI Refiner to ensure high-quality, professional log entries for your faculty mentor.</p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Log Entry Form */}
        <div className={cardClass + " p-6 rounded-2xl space-y-4"}>
          <h3 className="text-xl font-bold text-indigo-400">Add New Daily Log</h3>
          {message && (
            <div className={`p-3 rounded-lg text-sm transition duration-300 animate-fade-in-up ${isDark ? 'bg-teal-900/50 text-teal-400' : 'bg-teal-100 text-teal-700'}`}>
                {message}
            </div>
          )}

          <label className="block"><span className={subTextColor}>Date</span>
            <input type="date" name="date" value={logEntry.date} onChange={handleLogChange} className={`mt-1 block w-full p-3 border rounded-lg ${inputClass}`} />
          </label>
          <label className="block"><span className={subTextColor}>Hours Worked</span>
            <input type="number" name="hours" value={logEntry.hours} onChange={handleLogChange} min="1" max="12" className={`mt-1 block w-full p-3 border rounded-lg ${inputClass}`} />
          </label>
          <label className="block"><span className={subTextColor}>Tasks Accomplished Today (Brief Summary)</span>
            <textarea name="tasks" value={logEntry.tasks} onChange={handleLogChange} rows="4" placeholder="e.g., Cleaned the data sheet." className={`mt-1 block w-full p-3 border rounded-lg ${inputClass}`}></textarea>
          </label>
          
          {/* Gemini Feature 2: Task Expander Button */}
          <button
            onClick={handleTaskRefine}
            disabled={isExpanding}
            className={`w-full py-2 rounded-full text-white font-semibold transition duration-300 ease-in-out transform hover:scale-[1.05] active:scale-[0.95] ${
              isExpanding ? 'bg-indigo-300 cursor-wait' : 'bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-400/50 hover:shadow-lg'
            } text-sm`}
          >
            {isExpanding ? <Icon name="Loader" size={18} className="inline mr-2" /> : <Icon name="Sparkles" size={18} className="inline mr-1" />}
            {isExpanding ? 'Refining Task...' : '✨ Refine Task for Review'}
          </button>

          <button
            onClick={handleLogSubmit}
            className="w-full py-3 bg-teal-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] shadow-md hover:shadow-lg"
          >
            Save Final Log Entry
          </button>
        </div>

        {/* Report Generator & History */}
        <div className="space-y-6">
            <div className={cardClass + " p-6 rounded-2xl"}>
                <h3 className="text-xl font-bold text-teal-400 mb-4">Final Report Compiler</h3>
                <button
                    onClick={generateReport}
                    className="w-full py-3 bg-teal-600 text-white rounded-full font-semibold transition duration-300 transform hover:scale-[1.05] active:scale-[0.95] shadow-md hover:shadow-lg mb-4"
                >
                    Generate Internship Report Draft
                </button>
                <textarea
                    readOnly
                    value={generatedReport}
                    placeholder="Generated report will appear here..."
                    rows="10"
                    className={`w-full p-3 border rounded-lg text-sm font-mono resize-none ${inputClass}`}
                ></textarea>
            </div>
            <div className={cardClass + " p-6 rounded-2xl"}>
                <h3 className={`text-xl font-bold mb-4 ${isDark ? 'text-gray-200' : 'text-gray-800'}`}>Logbook History ({userData.logbook.length} Entries)</h3>
                <ul className="space-y-2 max-h-48 overflow-y-auto">
                    {userData.logbook.slice().reverse().map(log => (
                        <li key={log.id} className={`p-3 rounded-lg border-l-4 border-indigo-500 text-sm ${isDark ? 'bg-gray-700' : 'bg-indigo-50'}`}>
                            <span className="font-semibold">{log.date}</span>: {log.tasks.substring(0, 50)}... ({log.hours}hrs)
                        </li>
                    ))}
                </ul>
            </div>
        </div>
      </div>
    </div>
  );
};

{/* Skill Matrix View */}
const SkillMatrix = ({ userData, allSkills, theme }) => {
  const [selectedSkill, setSelectedSkill] = useState(null);
  const [isGeneratingProject, setIsGeneratingProject] = useState(false);
  const [projectIdea, setProjectIdea] = useState(null);

  const isDark = theme === 'dark';
  const cardClass = isDark ? 'bg-[#1e293b] text-gray-100 shadow-2xl' : 'bg-white text-gray-800 shadow-xl';
  const subTextColor = isDark ? 'text-gray-400' : 'text-gray-600';

  const getSkillGap = useCallback((skillId) => {
    return userData.enrolledSkills.includes(skillId) ? 'Acquired' : 'Gap Identified';
  }, [userData.enrolledSkills]);

  const handleSkillSelect = useCallback(async (skill) => {
    setSelectedSkill(skill);
    setProjectIdea(null);

    if (getSkillGap(skill.id) === 'Gap Identified') {
        setIsGeneratingProject(true);
        const systemPrompt = "You are an innovation coach. Based on the student's major and the skill gap, generate one concise, actionable micro-project idea (50 words max) and three bullet-point learning objectives (LOs) to help bridge this skill gap. The output must start with 'Project Idea:' followed by the idea, and then 'Learning Objectives:' followed by the list. Use strong, actionable verbs.";
        const userQuery = `Generate a micro-project idea for a student in "${userData.major}" who has a skill gap in "${skill.name}".`;

        const generatedText = await generateGeminiContent(userQuery, systemPrompt);
        setProjectIdea(generatedText);
        setIsGeneratingProject(false);
    }
  }, [userData.major, getSkillGap]);


  const renderProjectIdea = () => {
    if (isGeneratingProject) {
        return (
            <div className="flex flex-col items-center justify-center h-48 text-indigo-400">
                <Icon name="Loader" size={32} />
                <p className="mt-3 text-sm">Generating custom project idea...</p>
            </div>
        );
    }
    if (projectIdea) {
        return (
            <div className={`${isDark ? 'bg-indigo-900/20 text-gray-200' : 'bg-indigo-50 text-indigo-700'} p-4 rounded-lg border border-indigo-500/50 text-sm whitespace-pre-wrap`}>
                <h4 className="text-md font-bold text-indigo-400 mb-2 flex items-center"><Icon name="Sparkles" size={18} className="mr-2" /> AI-Generated Micro-Project</h4>
                <p className={`${isDark ? 'text-gray-200' : 'text-gray-700'}`}>{projectIdea}</p>
            </div>
        );
    }
    return <p className="text-gray-500 italic text-sm">Select a skill gap and click the button to get an AI-powered assignment.</p>
  }

  return (
    <div className="space-y-6 px-4 py-6 md:px-8">
      <h2 className={`text-3xl font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>Skill Readiness Matrix</h2>
      <p className={subTextColor}>Identify skill gaps and find targeted learning resources to become industry-ready.</p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Skill Grid */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className={`text-xl font-semibold ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>NEP Recommended Skills</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {allSkills.map((skill) => {
              const gapStatus = getSkillGap(skill.id);
              const isAcquired = gapStatus === 'Acquired';
              const bgColor = isDark ? (isAcquired ? 'bg-teal-900/30' : 'bg-indigo-900/30') : (isAcquired ? 'bg-teal-100' : 'bg-indigo-100');
              const borderColor = isAcquired ? 'border-teal-500' : 'border-indigo-500';
              const textColor = isDark ? (isAcquired ? 'text-teal-300' : 'text-indigo-300') : (isAcquired ? 'text-teal-700' : 'text-indigo-700');
              const indicatorBg = isAcquired ? 'bg-teal-500' : 'bg-indigo-500';

              return (
                <button
                  key={skill.id}
                  onClick={() => handleSkillSelect(skill)}
                  className={`p-5 rounded-2xl border ${borderColor} shadow-lg transition duration-300 hover:shadow-xl transform hover:scale-[1.03] active:scale-[0.98] text-left ${bgColor} ${textColor} animate-fade-in`}
                >
                  <p className="text-sm font-medium opacity-70">{skill.category}</p>
                  <p className="text-lg font-bold mt-1 text-gray-800 dark:text-white">{skill.name}</p>
                  <span className={`text-xs mt-2 inline-block font-semibold px-2 py-0.5 rounded-full ${indicatorBg} text-white`}>
                    {gapStatus}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Skill Detail Panel */}
        <div className={`${cardClass} p-6 rounded-2xl sticky top-20 h-fit`}>
          <h3 className={`text-xl font-bold border-b pb-3 mb-4 ${isDark ? 'text-white border-gray-700' : 'text-gray-800 border-gray-200'}`}>
            {selectedSkill ? selectedSkill.name : 'Select a Skill'} Details
          </h3>
          {selectedSkill ? (
            <div className="space-y-4">
              <p className={subTextColor}>
                This skill is highly valued by partners in the **{selectedSkill.category}** sector.
              </p>

              <h4 className="text-lg font-semibold text-teal-400">Skill Gap Meter:</h4>
              <div className={`h-2 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-300'}`}>
                  <div className={`h-full rounded-full transition-all duration-1000 ${getSkillGap(selectedSkill.id) === 'Acquired' ? 'w-full bg-teal-500' : 'w-1/3 bg-indigo-500'}`}></div>
              </div>
              <p className={`text-sm font-medium ${getSkillGap(selectedSkill.id) === 'Acquired' ? 'text-teal-400' : 'text-indigo-400'}`}>
                  Status: {getSkillGap(selectedSkill.id)}
              </p>

              <h4 className={`text-lg font-semibold pt-2 ${isDark ? 'text-gray-200' : 'text-gray-700'}`}>Recommended Resources:</h4>
              <ul className={`list-disc pl-5 text-sm ${subTextColor} space-y-1`}>
                <li>Complete the 'Intro to {selectedSkill.name}' course.</li>
                <li>Participate in the upcoming Industry Live Project.</li>
                <li>Mentor connect session: {selectedSkill.category} professionals (Nov 10).</li>
              </ul>
              
              {/* Gemini Feature 3: Micro-Project Idea Display/Button */}
              {getSkillGap(selectedSkill.id) === 'Gap Identified' && (
                <div className='mt-4'>
                    <button
                        onClick={() => handleSkillSelect(selectedSkill)} // Re-run generator
                        disabled={isGeneratingProject}
                        className={`w-full py-2 mb-2 rounded-full text-white font-semibold transition duration-300 ease-in-out transform hover:scale-[1.05] active:scale-[0.95] ${
                            isGeneratingProject ? 'bg-indigo-300 cursor-wait' : 'bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-400/50 hover:shadow-lg'
                        }`}
                    >
                        {isGeneratingProject ? <Icon name="Loader" size={18} className="inline mr-2" /> : <Icon name="Sparkles" size={18} className="inline mr-1" />}
                        {isGeneratingProject ? 'Generating Idea...' : '✨ Get Micro-Project Idea'}
                    </button>
                    {renderProjectIdea()}
                </div>
              )}

            </div>
          ) : (
            <p className="text-gray-500 italic">Click on a skill to view its status and learning recommendations.</p>
          )}
        </div>
      </div>
    </div>
  );
};


// --- Main App Component ---
const App = () => {
  const [currentRole, setCurrentRole] = useState(null);
  const [currentPage, setCurrentPage] = useState('landing');
  const [userData, setUserData] = useState(initialUserData);
  const [internships, setInternships] = useState(initialInternships);
  const [isReady, setIsReady] = useState(false);
  // Default to LIGHT theme as requested, ensuring theme is always synchronized
  const [theme, setTheme] = useState(storage.get('theme', 'light')); 

  const toggleTheme = () => {
      setTheme(prev => {
          const newTheme = prev === 'dark' ? 'light' : 'dark';
          storage.set('theme', newTheme);
          return newTheme;
      });
  };

  // Data Initialization (Local Storage Seeding)
  useEffect(() => {
    // Ensuring user name is updated globally for the session
    const storedUser = storage.get('nepUser');
    const updatedInitialUser = { ...initialUserData, name: 'Sumit Dubey', resumeFile: 'sumit_dubey_resume.pdf' };
    
    if (storedUser) {
      // Overwrite name in case user loaded old data
      setUserData({ ...storedUser, name: 'Sumit Dubey', resumeFile: 'sumit_dubey_resume.pdf' });
    } else {
      storage.set('nepUser', updatedInitialUser);
    }

    const storedInternships = storage.get('nepInternships');
    if (storedInternships) {
      setInternships(storedInternships);
    } else {
      storage.set('nepInternships', initialInternships);
    }

    setIsReady(true);
  }, []);

  const currentInternship = useMemo(() => 
    internships.find(i => i.id === userData.currentInternshipId) || initialInternships[0], 
    [internships, userData.currentInternshipId]
  );
  
  // Handle role change to set initial page
  useEffect(() => {
    if (currentRole) {
        if(currentRole === 'student') setCurrentPage('student_dashboard');
        else if(currentRole === 'faculty') setCurrentPage('faculty_dashboard');
        else setCurrentPage(`${currentRole}_dashboard`);
    } else {
        setCurrentPage('landing');
    }
  }, [currentRole]);


  const getPageContent = () => {
    if (!isReady) {
      return <div className="text-center p-20 text-xl text-gray-500 animate-pulse">Loading Campus Sync Data...</div>;
    }
    
    // Role-specific navigation logic
    if (currentRole === 'student') {
        switch (currentPage) {
            case 'student_dashboard':
                return <StudentDashboard userData={userData} currentInternship={currentInternship} theme={theme} setCurrentPage={setCurrentPage} />;
            case 'profile_management':
                return <ProfileManagement userData={userData} setUserData={setUserData} theme={theme} />;
            case 'internships':
                return <InternshipPortal internships={internships} setInternships={setInternships} userData={userData} setUserData={setUserData} theme={theme} />;
            case 'skills':
                return <SkillMatrix userData={userData} allSkills={initialSkills} theme={theme} />;
            case 'logbook':
                return <Logbook userData={userData} setUserData={setUserData} currentInternship={currentInternship} theme={theme} />;
            default:
                return <StudentDashboard userData={userData} currentInternship={currentInternship} theme={theme} setCurrentPage={setCurrentPage} />;
        }
    } else if (currentRole === 'faculty') {
        switch (currentPage) {
            case 'faculty_dashboard':
                return <FacultyDashboard setCurrentPage={setCurrentPage} theme={theme} />;
            case 'mentee_approvals':
                return <MenteeApprovals theme={theme} />;
            case 'mentee_analytics':
                return <MenteeAnalytics theme={theme} />;
            case 'add_assignment':
            case 'reports':
                return <AddAssignment theme={theme} />;
            case 'view_mentees':
                return <MenteeManagement theme={theme} />;
            default:
                return <FacultyDashboard setCurrentPage={setCurrentPage} theme={theme} />;
        }
    } else if (currentRole === 'employer') {
        switch (currentPage) {
            case 'employer_dashboard':
            case 'job_management':
            case 'candidate_pool':
            case 'interview_scheduling':
            case 'employer_analytics':
            case 'employer_reports':
                return <EmployerDashboard theme={theme} setCurrentPage={setCurrentPage} />;
            default:
                return <EmployerDashboard theme={theme} setCurrentPage={setCurrentPage} />;
        }
    } else if (currentRole === 'industry') {
        switch (currentPage) {
            case 'industry_dashboard':
            case 'post_opening':
            case 'manage_openings':
            case 'applicant_review':
            case 'industry_analytics':
            case 'partnership_management':
            case 'industry_reports':
                return <IndustryDashboard theme={theme} setCurrentPage={setCurrentPage} currentRole={currentRole} />;
            case 'intern_history':
                return <InternHistory theme={theme} />;
            default:
                return <IndustryDashboard theme={theme} setCurrentPage={setCurrentPage} currentRole={currentRole} />;
        }
    }
    
    // Default Landing Page
    return <LandingPage setCurrentRole={setCurrentRole} theme={theme} />;
  };

  const appBg = theme === 'dark' ? 'bg-[#0f172a]' : 'bg-gray-100';
  const contentMarginClass = currentRole ? 'md:ml-64' : '';

  return (
    <div className={`min-h-screen font-sans transition-all duration-500 ${appBg} overflow-x-hidden w-full`} style={{ fontFamily: 'Poppins, sans-serif' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;800&display=swap');
        
        :root {
            --font-modern: 'Poppins', sans-serif;
            --font-elegant: 'Poppins', sans-serif;
        }

        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes slideInTop { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fadeIn 0.5s ease-out; }
        .animate-fade-in-up { animation: fadeIn 0.5s ease-out 0.1s backwards; }
        .animate-slide-in-top { animation: slideInTop 0.5s ease-out; }
        
        @keyframes blob {
            0% { transform: translate(0px, 0px) scale(1); }
            33% { transform: translate(30px, -50px) scale(1.1); }
            66% { transform: translate(-20px, 20px) scale(0.9); }
            100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob { animation: blob 7s infinite; }
        .animation-delay-2000 { animation-delay: 2s; }
        .animation-delay-4000 { animation-delay: 4s; }

        * { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); } 
        
        .main-content-padding { padding-bottom: 3rem; }
        @media (max-width: 639px) {
            .main-content-padding {
                padding-bottom: 70px;
            }
        }
        /* Custom class for vertical spacing between sidebar and content */
        .sidebar-divider {
            box-shadow: 1px 0 0 0 var(--border-color);
        }
        :root[data-theme="light"] {
             --border-color: #e5e7eb; /* Light gray */
        }
        :root[data-theme="dark"] {
             --border-color: #374151; /* Dark gray */
        }
      `}</style>
      
      <NavBar 
        currentRole={currentRole}
        setCurrentRole={setCurrentRole}
        theme={theme}
        toggleTheme={toggleTheme}
      />
      
      {/* Sidebar is fixed, positioned on the left and given the divider */}
      {currentRole && <Sidebar currentPage={currentPage} setCurrentPage={setCurrentPage} currentRole={currentRole} theme={theme} />}

      {/* Main content adjusts its left margin (ml-64) when the sidebar is present. */}
      {/* The inner div handles the 75% max width and left-bias when a role is selected. */}
      <main className={`w-full ${contentMarginClass} pt-16 main-content-padding`}>
        <div className={`
            max-w-7xl mx-auto
            ${currentRole ? 'md:max-w-[75vw]' : 'lg:max-w-6xl'} 
            ${currentRole ? 'md:ml-4 md:mr-auto' : 'mx-auto'}
            ${currentRole ? 'border-l-2 border-gray-200 dark:border-gray-800 md:pl-6' : ''}
        `}>
            {getPageContent()}
        </div>
      </main>

    </div>
  );
};

export default App;
