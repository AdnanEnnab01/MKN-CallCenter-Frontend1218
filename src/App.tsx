import './App.css'
import { type CSSProperties, useState, useEffect, type ChangeEvent } from 'react'

// Base URL for backend API
const API_BASE_URL = 'http://127.0.0.1:8000'

type AuthView = 'login' | 'register' | 'dashboard'
type DashboardView = 'call' | 'signals'

type Lead = {
  name: string
  number: string
  intent: 'High Intent' | 'Medium Intent' | 'Low Intent'
  date: string
  callSummary?: string
  personNature?: string
  personalInfo?: string
}

type SimpleLead = {
  id: string
  name: string
  number: string
}

function App() {
  const [view, setView] = useState<AuthView>('login')
  const [dashboardView, setDashboardView] = useState<DashboardView>('call')

  // Form state
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')

  const [leadData, setLeadData] = useState<Lead[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Call page state
  const [callName, setCallName] = useState('')
  const [callNumber, setCallNumber] = useState('')
  const [simpleLeads, setSimpleLeads] = useState<SimpleLead[]>([])
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [showLoginErrorModal, setShowLoginErrorModal] = useState(false)
  const [showRegisterSuccessModal, setShowRegisterSuccessModal] = useState(false)
  const [showCallAllModal, setShowCallAllModal] = useState(false)
  const [showUploadResultModal, setShowUploadResultModal] = useState(false)
  const [uploadResult, setUploadResult] = useState<{total: number, success: number, failed: number, details: any[]} | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [campaignGoal, setCampaignGoal] = useState('')
  const [campaignRoadmap, setCampaignRoadmap] = useState('')

  const isLogin = view === 'login'


  useEffect(() => {
  const fetchSimpleLeads = async () => {
    setLoading(true)
    setError("")

    try {
      const token = localStorage.getItem("token")

      const res = await fetch(`${API_BASE_URL}/airtable/getclients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          auth: `Bearer ${token}`
        },
        body: JSON.stringify({}) // يمكن تركها فارغة إذا لا تحتاج بيانات إضافية
      })

      if (res.status === 401) {
        localStorage.removeItem("token")
        setView("login")
        return
      }

      const data = await res.json()

      // حول البيانات إلى صيغة SimpleLead
      const leads: SimpleLead[] = (data.records || []).map((r: any) => ({
        id: r.id,
        name: r.fields.Name ?? '',
        number: r.fields.Number ?? ''
      }))
      

      setSimpleLeads(leads)
    } catch (err) {
      console.error("Error fetching simple leads:", err)
      setError("Failed to load potential clients.")
    } finally {
      setLoading(false)
    }
  }

  // استدعي الدالة عند دخول dashboard & call page
  if (view === "dashboard" && dashboardView === "call") {
    fetchSimpleLeads()
  }
}, [view, dashboardView])
  // Auto-login if token exists
  useEffect(() => {
    const token = localStorage.getItem("token")
    if (token) {
      setView("dashboard")
    }
  }, [])

  // REGISTER
const handleRegister = async () => {
  setError('') // امسح أي خطأ سابق

  if (!email || !password || !name) {
    setError('You must fill all fields')
    return
  }

  if (password !== confirm) {
    setError('Passwords do not match')
    return
  }

  try {
    const res = await fetch(`${API_BASE_URL}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_name: name,
        email,
        password
      })
    })

    const data = await res.json()
    console.log("REGISTER RESPONSE:", data)

    if (res.ok && data?.session?.access_token) {
      console.log("token", data.session.access_token)
      localStorage.setItem("token", data.session.access_token)
      setError('') // امسح أي أخطاء
      setShowRegisterSuccessModal(true) // عرض بوب أب النجاح
    } else {
      setError(data?.detail || 'Registration failed') // عرض الخطأ من backend
    }
  } catch (err: any) {
    console.error('Register error:', err)
    setError(err.message || 'Network error')
  }
}



  // LOGIN
  const handleLogin = async () => {
    if (!email || !password) {
      setError('You must fill all fields')
      return
    }
    
    try {
      const res = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })
    
      const data = await res.json()
      console.log("LOGIN RESPONSE:", data)
    
      if (data?.session?.access_token) {
        localStorage.setItem("token", data.session.access_token)
        setView('dashboard')
        setError('') // امسح أي أخطاء سابقة
      } else {
        // عرض بوب أب بدلاً من رسالة الخطأ في الصفحة
        setShowLoginErrorModal(true)
        setError('') // امسح رسالة الخطأ القديمة
      }
    } catch (err) {
      console.error('Login error:', err)
      setShowLoginErrorModal(true)
      setError('') // امسح رسالة الخطأ القديمة
    }
  }

  // Fetch Airtable leads from backend
  const fetchLeadsFromBackend = async () => {
    setLoading(true)
    setError('')

    try {
      const token = localStorage.getItem("token")

      const res = await fetch(`${API_BASE_URL}/airtable`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          auth: `Bearer ${token}` 
        },
      })

      if (res.status === 401) {
        localStorage.removeItem("token")
        setView("login")
        return
      }

      const data = await res.json()
      const leads: Lead[] = (data.records || []).map((r: any) => ({
        name: r.fields.Name,
        number: r.fields.Number,
        intent: r.fields.Intent,
        date: r.fields.Date || new Date(r.createdTime).toLocaleDateString(),
        callSummary: r.fields['Call Summary'] || r.fields['CallSummary'] || '',
        personNature: r.fields['Person Nature'] || r.fields['PersonNature'] || '',
        personalInfo: r.fields['Person info'] || r.fields['Personal Info'] || r.fields['PersonalInfo'] || ''
      }))

      setLeadData(leads)
    } catch (err) {
      console.error('Error fetching leads:', err)
      setError('Failed to load leads.')
    } finally {
      setLoading(false)
    }
  }

  // Load leads when dashboard appears
useEffect(() => {
  if (view === 'dashboard' && dashboardView === 'signals') {
    fetchLeadsFromBackend()
  }
}, [view, dashboardView])

  // Add new simple lead (name + number only)
  const handleAddSimpleLead = async () => {
    if (!callName.trim() || !callNumber.trim()) return;
  
    const bodyToSend = {
      name: callName.trim(),
      number: callNumber.trim(),
    };
    const token = localStorage.getItem("token")
  
    try {
      const res = await fetch(`${API_BASE_URL}/airtable/save_clients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          auth :`Bearer ${token}`
        },
        body: JSON.stringify(bodyToSend),
      });
  
      const data = await res.json();
      console.log("Response from backend:", data);

      // إذا كان الرقم موجود مسبقاً (400 Bad Request)
      if (res.status === 400) {
        setShowDuplicateModal(true);
        return; // لا نضيف الرقم للواجهة ولا نمسح الحقول
      }

      // إذا نجح الحفظ
      if (res.ok && data?.id) {
        const next: SimpleLead = {
          id: data.id,
          name: callName.trim(),
          number: callNumber.trim(),
        }
        setSimpleLeads((prev) => [next, ...prev]);
        setCallName("");
        setCallNumber("");
      }
    } catch (err) {
      console.error("Error saving lead:", err);
    }
  };

  const handleDelete = async (recordId: string) => {
    if (!recordId) return
    const token = localStorage.getItem("token")

    try {
      const res = await fetch(
        `${API_BASE_URL}/airtable/delete_client/${recordId}`,
        {
          method: "DELETE",
          headers: {
            "Content-Type": "application/json",
            auth: `Bearer ${token}`,
          },
        }
      )

      if (!res.ok) {
        console.error("Delete failed with status", res.status)
        return
      }

      // حذف من الواجهة، ثم إعادة الجلب لضمان التطابق مع Airtable
      setSimpleLeads((prev) => prev.filter((lead) => lead.id !== recordId))
      const refresh = await fetch(`${API_BASE_URL}/airtable/getclients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          auth: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      })
      if (refresh.ok) {
        const refreshData = await refresh.json()
        const refreshed: SimpleLead[] = (refreshData.records || []).map((r: any) => ({
          id: r.id,
          name: r.fields.Name,
          number: r.fields.Number,
        }))
        setSimpleLeads(refreshed)
      }
    } catch (err) {
      console.error("Error deleting client:", err)
    }
  };

  // Placeholder call handlers (later connect to real telephony)
 
    const handleCallLead = async (lead: SimpleLead) => {
  console.log("Calling lead:", lead);

  try {
    const res = await fetch("https://n8n.srv1004057.hstgr.cloud/webhook/callone", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(lead), // إرسال بيانات lead كما هي
    });

    const data = await res.json();
    console.log("Response from n8n:", data);
  } catch (err) {
    console.error("Error calling lead:", err);
  }
};
 

  // Calculate estimated time for campaign
  // First batch = 5 minutes, each additional batch = 10 seconds
  const calculateEstimatedTime = (totalLeads: number) => {
    const LEADS_PER_BATCH = 2
    const FIRST_BATCH_DURATION_SECONDS = 5 * 60 // 5 minutes = 300 seconds
    const ADDITIONAL_BATCH_DURATION_SECONDS = 10 // 10 seconds for each additional batch
    
    const numberOfBatches = Math.ceil(totalLeads / LEADS_PER_BATCH)
    
    if (numberOfBatches === 0) {
      return { minutes: 0, seconds: 0, totalSeconds: 0 }
    }
    
    // First batch = 5 minutes, each additional batch = 10 seconds
    const totalTimeSeconds = FIRST_BATCH_DURATION_SECONDS + ((numberOfBatches - 1) * ADDITIONAL_BATCH_DURATION_SECONDS)
    
    const minutes = Math.floor(totalTimeSeconds / 60)
    const seconds = totalTimeSeconds % 60
    
    return { minutes, seconds, totalSeconds: totalTimeSeconds }
  }

  const handleCallAll = () => {
    // Open modal instead of calling API directly
    setShowCallAllModal(true)
  }

  const handleStartCampaign = async () => {
    // This will be connected to n8n later
    console.log('Starting campaign for', simpleLeads.length, 'leads')
    
    try {
      const res = await fetch("https://n8n.srv1004057.hstgr.cloud/webhook/calling", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await res.json();
      console.log("Response from n8n:", data);
      
      // Close modal after starting
      setShowCallAllModal(false)
    } catch (err) {
      console.error("Error calling lead:", err);
    }
  }

  const handleSaveCampaignDetails = async () => {
    const { totalSeconds } = calculateEstimatedTime(simpleLeads.length)

    const payload = {
      goal: campaignGoal,
      roadmap: campaignRoadmap,
      estimated_time_seconds: totalSeconds,
    }

    // Optional local backup
    const details = {
      ...payload,
      totalLeads: simpleLeads.length,
      savedAt: new Date().toISOString(),
    }
    localStorage.setItem('campaign_details', JSON.stringify(details))

    try {
      const token = localStorage.getItem('token')

      const res = await fetch(`${API_BASE_URL}/airtable/create_batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          auth: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        console.error('Failed to create batch:', data)
        return
      }

      const data = await res.json()
      console.log('Batch created successfully:', data)
    } catch (err) {
      console.error('Error creating batch:', err)
    }
  }

  // CSV/Excel upload for bulk numbers using bulk_upload API
  const handleCsvUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    // Validate file type
    const validExtensions = ['.csv', '.xls', '.xlsx']
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'))
    if (!validExtensions.includes(fileExtension)) {
      setError('Please upload a CSV or Excel file (.csv, .xls, .xlsx)')
      event.target.value = ''
      return
    }

    setIsUploading(true)
    setError('')

    const token = localStorage.getItem("token")
    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch(`${API_BASE_URL}/airtable/bulk_upload`, {
        method: 'POST',
        headers: {
          auth: `Bearer ${token}`
        },
        body: formData,
      })

      if (res.status === 401) {
        localStorage.removeItem("token")
        setView("login")
        setIsUploading(false)
        event.target.value = ''
        return
      }

      const data = await res.json()

      if (!res.ok) {
        setError(data?.detail || 'Failed to upload file')
        setIsUploading(false)
        event.target.value = ''
        return
      }

      // Store upload results
      setUploadResult(data)
      setShowUploadResultModal(true)

      // Refresh the leads list to show newly added leads
      if (data.success > 0) {
        // Fetch updated leads list
        const refreshRes = await fetch(`${API_BASE_URL}/airtable/getclients`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            auth: `Bearer ${token}`
          },
          body: JSON.stringify({}),
        })

        if (refreshRes.ok) {
          const refreshData = await refreshRes.json()
          const refreshed: SimpleLead[] = (refreshData.records || []).map((r: any) => ({
            id: r.id,
            name: r.fields.Name,
            number: r.fields.Number,
          }))
          setSimpleLeads(refreshed)
        }
      }
    } catch (err) {
      console.error('Error uploading file:', err)
      setError('Network error while uploading file')
    } finally {
      setIsUploading(false)
      // allow choosing same file again
      event.target.value = ''
    }
  }

  // DASHBOARD VIEW
  if (view === 'dashboard') {
    return (
      <div className="dashboard-root table-focused">
        <header className="dashboard-header">
          <div className="brand-logo-row">
            <img src="/mkn-logo.png" alt="MKN logo" className="brand-logo" />
            <span className="brand-name">MKN</span>
          </div>

          <button
            className="ghost-btn"
            onClick={() => {
              localStorage.removeItem("token")
              setView("login")
            }}
          >
            Sign out
          </button>
        </header>

        <div className="dashboard-tabs">
          <button
            className={`tab-btn ${dashboardView === 'call' ? 'active' : ''}`}
            onClick={() => setDashboardView('call')}
          >
            Call page
          </button>
          <button
            className={`tab-btn ${dashboardView === 'signals' ? 'active' : ''}`}
            onClick={() => setDashboardView('signals')}
          >
            Latest signals
          </button>
        </div>

        {dashboardView === 'call' && (
          <>
            {/* Call page: form + table */}
            <section className="dashboard-card quick-lead-card">
              <div className="table-header">
                <div>
                  <h2>Add new number</h2>
                  <p>Enter a name and phone number, then call them directly.</p>
                </div>
              </div>

              <div className="quick-lead-form">
                <div className="field">
                  <label>Full name</label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={callName}
                    onChange={(e) => setCallName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Phone number</label>
                  <input
                    type="tel"
                    placeholder="+966 5x xxx xxxx"
                    value={callNumber}
                    onChange={(e) => setCallNumber(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="primary-btn"
                  onClick={handleAddSimpleLead}
                >
                  Save
                </button>
              </div>
            </section>

            {/* CSV upload section */}
            <section className="dashboard-card csv-card">
              <div className="table-header">
                <div>
                  <h2>Import from CSV / Excel</h2>
                  <p>Upload a CSV file with two columns: name,number. Each row will be saved automatically.</p>
                </div>
              </div>
              <div className="csv-upload-row">
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleCsvUpload}
                  disabled={isUploading}
                  style={{
                    padding: '0.5rem',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    color: '#f9fafb',
                    cursor: isUploading ? 'not-allowed' : 'pointer',
                    opacity: isUploading ? 0.6 : 1
                  }}
                />
                {isUploading && (
                  <div style={{ marginTop: '0.5rem', color: '#fbbf24', fontSize: '0.9rem' }}>
                    Uploading and processing file...
                  </div>
                )}
                {error && (
                  <div style={{ marginTop: '0.5rem', color: '#ef4444', fontSize: '0.9rem' }}>
                    {error}
                  </div>
                )}
                <span className="csv-hint" style={{ marginTop: '0.5rem', display: 'block', fontSize: '0.9rem', color: '#94a3b8' }}>
                  Example format: Name,Number<br />
                  John Doe,+966501234567<br />
                  Jane Smith,+966502345678
                </span>
              </div>
            </section>

            <section className="dashboard-card data-table">
              <div className="table-header">
                <div>
                  <h2>Saved numbers</h2>
                  <p>Numbers added manually. Name and phone only.</p>
                </div>
              </div>

              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Number</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {simpleLeads.map((lead, index) => (
                      <tr
                        className="table-row"
                        key={lead.number + index}
                        style={{ '--row-index': index } as CSSProperties}
                      >
                        <td>
                          <strong>{lead.name}</strong>
                        </td>
                        <td>
                          <span className="muted">{lead.number}</span>
                        </td>
                        <td className="call-cell">
                          <button
                            type="button"
                            className="ghost-btn small"
                            onClick={() => handleCallLead(lead)}
                          >
                            Call
                          </button>
                          <button
                            type="button"
                            className="ghost-btn small"
                            style={{ marginLeft: '8px', color: 'red', borderColor: 'rgba(248,113,113,0.6)' }}
                            onClick={() => handleDelete(lead.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {simpleLeads.length > 0 && (
                <div className="call-all-row">
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={handleCallAll}
                  >
                    Call all
                  </button>
                </div>
              )}
            </section>

            {/* Duplicate Number Modal */}
            {showDuplicateModal && (
              <div className="modal-overlay" onClick={() => setShowDuplicateModal(false)}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <h2>Number Already Exists</h2>
                    <button 
                      className="modal-close"
                      onClick={() => setShowDuplicateModal(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    <p style={{ margin: 0, fontSize: '1rem', color: '#f9fafb' }}>
                      The number <strong>{callNumber}</strong> already exists in the database.
                      <br />
                      Please use a different number.
                    </p>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => setShowDuplicateModal(false)}
                    >
                      OK
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Call All Campaign Modal */}
            {showCallAllModal && (
              <div className="modal-overlay" onClick={() => setShowCallAllModal(false)}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <h2>Start Call Campaign</h2>
                    <button 
                      className="modal-close"
                      onClick={() => setShowCallAllModal(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          Goal of the campaign
                        </label>
                        <input
                          type="text"
                          value={campaignGoal}
                          onChange={(e) => setCampaignGoal(e.target.value)}
                          placeholder="Example: Book 20 qualified meetings for the sales team"
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.5rem',
                            border: '1px solid rgba(148, 163, 184, 0.5)',
                            backgroundColor: 'rgba(15, 23, 42, 0.8)',
                            color: '#f9fafb',
                            fontSize: '0.9rem',
                            outline: 'none',
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <label style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500 }}>
                          Campaign roadmap
                        </label>
                        <textarea
                          value={campaignRoadmap}
                          onChange={(e) => setCampaignRoadmap(e.target.value)}
                          placeholder="Example: 1) Warm-up intro, 2) Qualify lead, 3) Present main offer, 4) Handle objections, 5) Schedule follow-up call..."
                          rows={4}
                          style={{
                            padding: '0.5rem 0.75rem',
                            borderRadius: '0.5rem',
                            border: '1px solid rgba(148, 163, 184, 0.5)',
                            backgroundColor: 'rgba(15, 23, 42, 0.8)',
                            color: '#f9fafb',
                            fontSize: '0.9rem',
                            outline: 'none',
                            resize: 'vertical',
                          }}
                        />
                      </div>

                      {(() => {
                        const { minutes, seconds } = calculateEstimatedTime(simpleLeads.length)
                        const numberOfBatches = Math.ceil(simpleLeads.length / 2)
                        
                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            <p style={{ margin: 0, fontSize: '1rem', color: '#f9fafb' }}>
                              <strong>Total number of people:</strong> {simpleLeads.length}
                            </p>
                            <p style={{ margin: 0, fontSize: '1rem', color: '#f9fafb' }}>
                              <strong>Number of batches:</strong> {numberOfBatches} (each batch contains 2 subscribers)
                            </p>
                            <p style={{ margin: 0, fontSize: '1rem', color: '#f9fafb' }}>
                              <strong>Estimated time:</strong> {minutes} minute{minutes !== 1 ? 's' : ''} and {seconds} second{seconds !== 1 ? 's' : ''}
                            </p>
                            <p style={{ margin: 0, fontSize: '0.9rem', color: '#94a3b8', marginTop: '0.25rem' }}>
                              Note: The first batch takes 5 minutes, and each additional batch adds 10 seconds.
                            </p>
                          </div>
                        )
                      })()}
                    </div>
                  </div>
                  <div
                    className="modal-footer"
                    style={{
                      display: 'flex',
                      gap: '0.5rem',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <button
                      type="button"
                      className="ghost-btn small"
                      onClick={handleSaveCampaignDetails}
                    >
                      Save details
                    </button>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        type="button"
                        className="ghost-btn"
                        onClick={() => setShowCallAllModal(false)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="primary-btn"
                        onClick={handleStartCampaign}
                      >
                        Start Campaign
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Upload Result Modal */}
            {showUploadResultModal && uploadResult && (
              <div className="modal-overlay" onClick={() => setShowUploadResultModal(false)}>
                <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto' }}>
                  <div className="modal-header">
                    <h2>Upload Results</h2>
                    <button 
                      className="modal-close"
                      onClick={() => setShowUploadResultModal(false)}
                    >
                      ×
                    </button>
                  </div>
                  <div className="modal-body">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: '120px', padding: '0.75rem', backgroundColor: 'rgba(15, 23, 42, 0.6)', borderRadius: '0.5rem' }}>
                          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.25rem' }}>Total</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#f9fafb' }}>{uploadResult.total}</div>
                        </div>
                        <div style={{ flex: 1, minWidth: '120px', padding: '0.75rem', backgroundColor: 'rgba(34, 197, 94, 0.2)', borderRadius: '0.5rem' }}>
                          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.25rem' }}>Success</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#22c55e' }}>{uploadResult.success}</div>
                        </div>
                        <div style={{ flex: 1, minWidth: '120px', padding: '0.75rem', backgroundColor: 'rgba(239, 68, 68, 0.2)', borderRadius: '0.5rem' }}>
                          <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginBottom: '0.25rem' }}>Failed</div>
                          <div style={{ fontSize: '1.5rem', fontWeight: 600, color: '#ef4444' }}>{uploadResult.failed}</div>
                        </div>
                      </div>

                      {uploadResult.failed > 0 && (
                        <div style={{ marginTop: '0.5rem' }}>
                          <div style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500, marginBottom: '0.5rem' }}>
                            Failed rows:
                          </div>
                          <div style={{ maxHeight: '200px', overflowY: 'auto', backgroundColor: 'rgba(15, 23, 42, 0.4)', borderRadius: '0.5rem', padding: '0.75rem' }}>
                            {uploadResult.details
                              .filter((d: any) => d.status === 'failed')
                              .map((detail: any, idx: number) => (
                                <div key={idx} style={{ fontSize: '0.85rem', color: '#fca5a5', marginBottom: '0.25rem', padding: '0.25rem 0' }}>
                                  Row {detail.row}: {detail.error}
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                      {uploadResult.success > 0 && (
                        <div style={{ marginTop: '0.5rem' }}>
                          <div style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 500, marginBottom: '0.5rem' }}>
                            Successfully imported:
                          </div>
                          <div style={{ maxHeight: '200px', overflowY: 'auto', backgroundColor: 'rgba(15, 23, 42, 0.4)', borderRadius: '0.5rem', padding: '0.75rem' }}>
                            {uploadResult.details
                              .filter((d: any) => d.status === 'success')
                              .slice(0, 10)
                              .map((detail: any, idx: number) => (
                                <div key={idx} style={{ fontSize: '0.85rem', color: '#86efac', marginBottom: '0.25rem', padding: '0.25rem 0' }}>
                                  Row {detail.row}: {detail.name} - {detail.number}
                                </div>
                              ))}
                            {uploadResult.success > 10 && (
                              <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.5rem', fontStyle: 'italic' }}>
                                ... and {uploadResult.success - 10} more
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="modal-footer">
                    <button
                      type="button"
                      className="primary-btn"
                      onClick={() => setShowUploadResultModal(false)}
                    >
                      OK
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {dashboardView === 'signals' && (
          <section className="dashboard-card data-table full" style={{ padding: '0', overflow: 'hidden' }}>
            <div className="table-header" style={{ 
              padding: '2.5rem 2.5rem 2rem',
              borderBottom: '1px solid rgba(148, 163, 184, 0.15)',
              background: 'rgba(30, 41, 59, 0.4)'
            }}>
              <div>
                <h2 style={{ 
                  fontSize: '2rem', 
                  fontWeight: 600, 
                  marginBottom: '0.5rem',
                  color: '#e2e8f0',
                  letterSpacing: '-0.02em'
                }}>
                  Latest Signals
                </h2>
                <p style={{ color: '#94a3b8', fontSize: '1rem', fontWeight: 400 }}>
                  Comprehensive lead information with call summaries and personal insights
                </p>
              </div>
            </div>

            <div style={{ padding: '2rem', maxHeight: 'calc(100vh - 300px)', overflowY: 'auto' }}>
              {loading && (
                <div style={{ 
                  display: 'flex', 
                  justifyContent: 'center', 
                  alignItems: 'center', 
                  padding: '6rem',
                  flexDirection: 'column',
                  gap: '1.5rem'
                }}>
                  <div style={{
                    width: '50px',
                    height: '50px',
                    border: '4px solid rgba(217, 119, 6, 0.2)',
                    borderTopColor: '#d97706',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                  }}></div>
                  <p style={{ color: '#94a3b8', fontSize: '1rem' }}>Loading leads...</p>
                </div>
              )}
              {error && (
                <div style={{
                  padding: '1.5rem',
                  backgroundColor: 'rgba(239, 68, 68, 0.1)',
                  border: '2px solid rgba(239, 68, 68, 0.3)',
                  borderRadius: '1rem',
                  color: '#fca5a5',
                  fontSize: '1rem'
                }}>
                  {error}
                </div>
              )}

              {!loading && !error && (
                <div style={{
                  backgroundColor: 'rgba(30, 41, 59, 0.4)',
                  borderRadius: '1.5rem',
                  border: '1px solid rgba(148, 163, 184, 0.15)',
                  overflow: 'hidden',
                  boxShadow: '0 10px 40px rgba(0, 0, 0, 0.2)',
                  overflowX: 'auto',
                  overflowY: 'auto'
                }}>
                  <div style={{ minWidth: '100%', width: 'max-content' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1200px' }}>
                    <thead>
                      <tr style={{
                        background: 'rgba(30, 41, 59, 0.6)',
                        borderBottom: '1px solid rgba(148, 163, 184, 0.2)'
                      }}>
                        <th style={{
                          padding: '1.25rem 1.5rem',
                          textAlign: 'left',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: '#cbd5e1',
                          borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                          minWidth: '180px',
                          whiteSpace: 'nowrap'
                        }}>Name</th>
                        <th style={{
                          padding: '1.25rem 1.5rem',
                          textAlign: 'left',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: '#cbd5e1',
                          borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                          minWidth: '160px',
                          whiteSpace: 'nowrap'
                        }}>Number</th>
                        <th style={{
                          padding: '1.25rem 1.5rem',
                          textAlign: 'left',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: '#cbd5e1',
                          borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                          minWidth: '250px',
                          whiteSpace: 'nowrap'
                        }}>Call Summary</th>
                        <th style={{
                          padding: '1.25rem 1.5rem',
                          textAlign: 'left',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: '#cbd5e1',
                          borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                          minWidth: '180px',
                          whiteSpace: 'nowrap'
                        }}>Person Nature</th>
                        <th style={{
                          padding: '1.25rem 1.5rem',
                          textAlign: 'left',
                          fontSize: '0.875rem',
                          fontWeight: 600,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                          color: '#cbd5e1',
                          minWidth: '250px',
                          whiteSpace: 'nowrap'
                        }}>Personal Info</th>
                      </tr>
                    </thead>

                    <tbody>
                      {leadData.length === 0 ? (
                        <tr>
                          <td colSpan={5} style={{ padding: '4rem', textAlign: 'center', color: '#64748b' }}>
                            No leads found
                          </td>
                        </tr>
                      ) : (
                        leadData.map((lead, index) => (
                          <tr
                            key={lead.name + index}
                            style={{
                              borderBottom: '1px solid rgba(148, 163, 184, 0.08)',
                              transition: 'all 0.2s ease',
                              background: index % 2 === 0 
                                ? 'rgba(30, 41, 59, 0.3)' 
                                : 'rgba(30, 41, 59, 0.2)'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(30, 41, 59, 0.5)'
                              e.currentTarget.style.boxShadow = 'inset 0 0 0 1px rgba(148, 163, 184, 0.1)'
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = index % 2 === 0 
                                ? 'rgba(30, 41, 59, 0.3)' 
                                : 'rgba(30, 41, 59, 0.2)'
                              e.currentTarget.style.boxShadow = 'none'
                            }}
                          >
                            {/* Name */}
                            <td style={{
                              padding: '1.5rem',
                              borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                              verticalAlign: 'middle'
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{
                                  width: '50px',
                                  height: '50px',
                                  borderRadius: '12px',
                                  background: 'linear-gradient(120deg, rgba(217, 119, 6, 0.6) 0%, rgba(245, 158, 11, 0.6) 100%)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '1.1rem',
                                  fontWeight: 600,
                                  color: '#fbbf24',
                                  boxShadow: '0 2px 8px rgba(217, 119, 6, 0.2)',
                                  flexShrink: 0,
                                  border: '1px solid rgba(217, 119, 6, 0.3)'
                                }}>
                                  {lead.name.split(' ').map((s: string) => s[0]).join('').slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                  <div style={{
                                    fontSize: '1rem',
                                    fontWeight: 700,
                                    color: '#f9fafb',
                                    marginBottom: '0.25rem'
                                  }}>
                                    {lead.name}
                                  </div>
                                  <div style={{
                                    fontSize: '0.75rem',
                                    color: '#94a3b8',
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.05em'
                                  }}>
                                    Lead
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Number */}
                            <td style={{
                              padding: '1.5rem',
                              borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                              verticalAlign: 'middle'
                            }}>
                              <div style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                padding: '0.5rem 0.75rem',
                                backgroundColor: 'rgba(148, 163, 184, 0.1)',
                                borderRadius: '0.5rem',
                                border: '1px solid rgba(148, 163, 184, 0.2)'
                              }}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
                                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                                </svg>
                                <span style={{
                                  fontFamily: 'monospace',
                                  fontSize: '0.9rem',
                                  color: '#cbd5e1',
                                  fontWeight: 500
                                }}>
                                  {lead.number}
                                </span>
                              </div>
                            </td>

                            {/* Call Summary */}
                            <td style={{
                              padding: '1.5rem',
                              borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                              verticalAlign: 'top',
                              maxWidth: '300px'
                            }}>
                              {lead.callSummary ? (
                                <div style={{
                                  padding: '0.875rem 1rem',
                                  backgroundColor: 'rgba(148, 163, 184, 0.08)',
                                  border: '1px solid rgba(148, 163, 184, 0.15)',
                                  borderRadius: '0.75rem',
                                  color: '#e2e8f0',
                                  fontSize: '0.9rem',
                                  lineHeight: '1.6',
                                  maxHeight: '120px',
                                  overflowY: 'auto',
                                  wordBreak: 'break-word'
                                }}>
                                  {lead.callSummary}
                                </div>
                              ) : (
                                <span style={{
                                  color: '#64748b',
                                  fontSize: '0.875rem',
                                  fontStyle: 'italic'
                                }}>
                                  No summary available
                                </span>
                              )}
                            </td>

                            {/* Person Nature */}
                            <td style={{
                              padding: '1.5rem',
                              borderRight: '1px solid rgba(148, 163, 184, 0.1)',
                              verticalAlign: 'middle'
                            }}>
                              {lead.personNature ? (
                                <div style={{
                                  display: 'inline-block',
                                  padding: '0.5rem 1rem',
                                  backgroundColor: 'rgba(148, 163, 184, 0.12)',
                                  border: '1px solid rgba(148, 163, 184, 0.2)',
                                  borderRadius: '0.75rem',
                                  color: '#cbd5e1',
                                  fontSize: '0.875rem',
                                  fontWeight: 500,
                                  textTransform: 'capitalize'
                                }}>
                                  {lead.personNature}
                                </div>
                              ) : (
                                <span style={{
                                  color: '#64748b',
                                  fontSize: '0.875rem',
                                  fontStyle: 'italic'
                                }}>
                                  Not specified
                                </span>
                              )}
                            </td>

                            {/* Personal Info */}
                            <td style={{
                              padding: '1.5rem',
                              verticalAlign: 'top',
                              maxWidth: '300px'
                            }}>
                              {lead.personalInfo ? (
                                <div style={{
                                  padding: '0.875rem 1rem',
                                  backgroundColor: 'rgba(148, 163, 184, 0.08)',
                                  border: '1px solid rgba(148, 163, 184, 0.15)',
                                  borderRadius: '0.75rem',
                                  color: '#e2e8f0',
                                  fontSize: '0.9rem',
                                  lineHeight: '1.6',
                                  maxHeight: '120px',
                                  overflowY: 'auto',
                                  wordBreak: 'break-word'
                                }}>
                                  {lead.personalInfo}
                                </div>
                              ) : (
                                <span style={{
                                  color: '#64748b',
                                  fontSize: '0.875rem',
                                  fontStyle: 'italic'
                                }}>
                                  No additional info
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    )
  }

  // LOGIN + REGISTER PAGE
  return (
    <div className="app-root">
      <div className="brand-side">
        <div className="brand-overlay" />
        <div className="brand-content">
          <div className="brand-logo-row">
            <img src="/mkn-logo.png" alt="MKN logo" className="brand-logo" />
            <span className="brand-name">MKN</span>
          </div>
          <h1 className="brand-headline">
            Welcome to <span className="brand-glow-word">MKN</span> Dashboard
          </h1>
          <p className="brand-subtitle">MKN Real Estate Development - Call Center</p>
        </div>
      </div>

      <div className="auth-side">
        <div className="auth-shell">
          <div className="auth-toggle">
            <button
              className={`toggle-btn ${isLogin ? 'active' : ''}`}
              onClick={() => {
                setView('login')
                setError('')
              }}
            >
              Login
            </button>
            <button
              className={`toggle-btn ${!isLogin ? 'active' : ''}`}
              onClick={() => {
                setView('register')
                setError('')
              }}
            >
              Register
            </button>

            <div className={`toggle-indicator ${isLogin ? 'left' : 'right'}`} />
          </div>

          <div className="auth-forms">
            {/* LOGIN PANEL */}
            <div className={`auth-form-panel ${isLogin ? 'panel-active' : 'panel-inactive-left'}`}>
              <h2 className="auth-title">Sign in to MKN</h2>

              <form
                className="auth-form"
                onSubmit={e => {
                  e.preventDefault()
                  handleLogin()
                }}
              >
                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Password</label>
                  <input
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                  />
                </div>

                <button type="submit" className="primary-btn">
                  Continue
                </button>
              </form>
            </div>

            {/* REGISTER PANEL */}
            <div className={`auth-form-panel ${!isLogin ? 'panel-active' : 'panel-inactive-right'}`}>
              <h2 className="auth-title">Create your account</h2>

              <form
                className="auth-form"
                onSubmit={e => {
                  e.preventDefault()
                  handleRegister()
                }}
              >
                {error && <p className="error-text">{error}</p>}
                <div className="field">
                  <label>Full name</label>
                  <input
                    type="text"
                    placeholder="John Doe"
                    value={name}
                    onChange={e => setName(e.target.value)}
                  />
                </div>

                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>

                <div className="field-row">
                  <div className="field">
                    <label>Password</label>
                    <input
                      type="password"
                      placeholder="Create a password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label>Confirm password</label>
                    <input
                      type="password"
                      placeholder="Repeat your password"
                      value={confirm}
                      onChange={e => setConfirm(e.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" className="primary-btn">
                  Create account
                </button>
              </form>
            </div>
          </div>

          {/* Login Error Modal */}
          {showLoginErrorModal && (
            <div className="modal-overlay" onClick={() => setShowLoginErrorModal(false)}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2>Login Error</h2>
                  <button 
                    className="modal-close"
                    onClick={() => setShowLoginErrorModal(false)}
                  >
                    ×
                  </button>
                </div>
                <div className="modal-body">
                  <p style={{ margin: 0, fontSize: '1rem', color: '#f9fafb' }}>
                    Email or password is incorrect.
                    <br />
                    Please try again.
                  </p>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => setShowLoginErrorModal(false)}
                  >
                    OK
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Register Success Modal */}
          {showRegisterSuccessModal && (
            <div className="modal-overlay" onClick={() => {
              setShowRegisterSuccessModal(false)
              setView('dashboard')
            }}>
              <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <h2>Registration Successful</h2>
                  <button 
                    className="modal-close"
                    onClick={() => {
                      setShowRegisterSuccessModal(false)
                      setView('dashboard')
                    }}
                  >
                    ×
                  </button>
                </div>
                <div className="modal-body">
                  <p style={{ margin: 0, fontSize: '1rem', color: '#f9fafb' }}>
                    Your account has been created successfully!
                    <br />
                    You will be redirected to the dashboard.
                  </p>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="primary-btn"
                    onClick={() => {
                      setShowRegisterSuccessModal(false)
                      setView('dashboard')
                    }}
                  >
                    OK
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App

