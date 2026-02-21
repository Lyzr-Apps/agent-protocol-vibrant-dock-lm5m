'use client'

import React, { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  RiDashboardLine,
  RiServerLine,
  RiShieldLine,
  RiWifiLine,
  RiTestTubeLine,
  RiAddLine,
  RiFileCopyLine,
  RiDownloadLine,
  RiSearchLine,
  RiCheckLine,
  RiCloseLine,
  RiArrowRightSLine,
  RiTimeLine,
  RiShieldCheckLine,
  RiMailLine,
  RiCheckDoubleLine,
  RiMenuLine,
  RiShareLine,
  RiArrowLeftSLine,
  RiArrowDownSLine,
  RiDeleteBinLine,
  RiEyeLine,
  RiLoader4Line,
  RiAlertLine,
  RiPlayLine,
  RiCodeSLine
} from 'react-icons/ri'

// --- Constants ---
const AGENT_IDS = {
  ONBOARDING: '699a0a445c51ba0c6ba1b0cc',
  TRUST_POLICY: '699a0a45c769218e9f83eb40',
  COMMUNICATION: '699a0a456c4c5162bafb2b89',
  PROTOCOL_TEST: '699a0a456c4c5162bafb2b8b',
}

const THEME_VARS: React.CSSProperties & Record<string, string> = {
  '--background': '231 18% 14%',
  '--foreground': '60 30% 96%',
  '--card': '232 16% 18%',
  '--card-foreground': '60 30% 96%',
  '--popover': '232 16% 18%',
  '--popover-foreground': '60 30% 96%',
  '--primary': '265 89% 72%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '232 16% 24%',
  '--secondary-foreground': '60 30% 96%',
  '--accent': '135 94% 60%',
  '--accent-foreground': '231 18% 10%',
  '--destructive': '0 100% 62%',
  '--destructive-foreground': '0 0% 100%',
  '--muted': '232 16% 28%',
  '--muted-foreground': '228 10% 62%',
  '--border': '232 16% 28%',
  '--input': '232 16% 32%',
  '--ring': '265 89% 72%',
  '--radius': '0.875rem',
  '--sidebar-background': '231 18% 12%',
  '--sidebar-foreground': '60 30% 96%',
  '--sidebar-border': '232 16% 22%',
  '--sidebar-primary': '265 89% 72%',
  '--sidebar-accent': '232 16% 20%',
  '--chart-1': '265 89% 72%',
  '--chart-2': '135 94% 60%',
  '--chart-3': '191 97% 70%',
  '--chart-4': '326 100% 68%',
  '--chart-5': '31 100% 65%',
}

// --- Types ---
interface RegisteredAgent {
  id: string
  name: string
  organization: string
  capabilities: string[]
  endpoint: string
  authMethod: string
  status: 'active' | 'pending' | 'inactive'
  createdAt: string
  configData?: Record<string, any>
}

interface SavedPolicy {
  id: string
  name: string
  scope: string
  status: 'active' | 'draft'
  lastModified: string
  policyData?: Record<string, any>
}

interface CommunicationEvent {
  id: string
  sender: string
  receiver: string
  messageType: string
  timestamp: string
  latency: string
  status: 'success' | 'failed' | 'timeout'
}

interface TestResult {
  id: string
  agentA: string
  agentB: string
  scenarios: string[]
  score: string
  timestamp: string
  resultData?: Record<string, any>
}

// --- Helpers ---
function safeParseJSON(str: string): any {
  if (!str || str === 'sample string') return null
  try {
    return JSON.parse(str)
  } catch {
    return str
  }
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15)
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// --- Sub-components ---

function CodeBlock({ code, title, filename }: { code: string; title?: string; filename?: string }) {
  const [copied, setCopied] = useState(false)
  const handleCopy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  const handleDownload = () => {
    const blob = new Blob([code], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename || 'config.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="rounded-lg overflow-hidden border border-border">
      {title && (
        <div className="flex items-center justify-between px-4 py-2 bg-secondary/50 border-b border-border">
          <span className="text-xs font-medium text-muted-foreground font-mono">{title}</span>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 px-2 text-xs">
              {copied ? <RiCheckLine className="w-3 h-3" /> : <RiFileCopyLine className="w-3 h-3" />}
              <span className="ml-1">{copied ? 'Copied' : 'Copy'}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleDownload} className="h-7 px-2 text-xs">
              <RiDownloadLine className="w-3 h-3" />
              <span className="ml-1">Download</span>
            </Button>
          </div>
        </div>
      )}
      <ScrollArea className="max-h-80">
        <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto" style={{ background: 'hsl(231, 18%, 10%)' }}>
          <code className="text-foreground">{code}</code>
        </pre>
      </ScrollArea>
    </div>
  )
}

function LoadingBar({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8">
      <div className="w-64 h-1.5 rounded-full overflow-hidden" style={{ background: 'hsl(232, 16%, 28%)' }}>
        <div className="h-full rounded-full animate-pulse" style={{ background: 'hsl(265, 89%, 72%)', width: '60%', animation: 'pulse 1.5s ease-in-out infinite' }} />
      </div>
      <span className="text-sm text-muted-foreground">{text}</span>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; text: string }> = {
    active: { bg: 'hsl(135, 94%, 60%)', text: 'hsl(231, 18%, 10%)' },
    success: { bg: 'hsl(135, 94%, 60%)', text: 'hsl(231, 18%, 10%)' },
    pending: { bg: 'hsl(31, 100%, 65%)', text: 'hsl(231, 18%, 10%)' },
    failed: { bg: 'hsl(0, 100%, 62%)', text: 'hsl(0, 0%, 100%)' },
    timeout: { bg: 'hsl(31, 100%, 65%)', text: 'hsl(231, 18%, 10%)' },
    inactive: { bg: 'hsl(232, 16%, 28%)', text: 'hsl(60, 30%, 96%)' },
    draft: { bg: 'hsl(232, 16%, 28%)', text: 'hsl(60, 30%, 96%)' },
  }
  const colors = map[status] || map['inactive']
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold" style={{ background: colors.bg, color: colors.text }}>
      {status}
    </span>
  )
}

function MetricCard({ icon, count, label, color }: { icon: React.ReactNode; count: number; label: string; color: string }) {
  return (
    <Card className="relative overflow-hidden transition-all duration-300 hover:scale-[1.02]" style={{ boxShadow: `0 0 20px ${color}15, 0 4px 20px rgba(0,0,0,0.3)` }}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-3xl font-bold tracking-tight" style={{ color }}>{count}</p>
            <p className="text-xs text-muted-foreground mt-1 tracking-wide uppercase">{label}</p>
          </div>
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${color}20`, color }}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ResponseSection({ title, content, defaultOpen }: { title: string; content: string; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen || false)
  const parsed = safeParseJSON(content)
  const displayContent = typeof parsed === 'object' && parsed !== null
    ? JSON.stringify(parsed, null, 2)
    : String(content ?? '')

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button className="flex items-center justify-between w-full px-4 py-3 rounded-lg bg-secondary/50 hover:bg-secondary/80 transition-colors text-left">
          <span className="text-sm font-medium">{title}</span>
          {open ? <RiArrowDownSLine className="w-4 h-4" /> : <RiArrowRightSLine className="w-4 h-4" />}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2">
        {typeof parsed === 'object' && parsed !== null ? (
          <CodeBlock code={displayContent} title={title} filename={`${title.toLowerCase().replace(/\s+/g, '_')}.json`} />
        ) : (
          <div className="px-4 py-3 rounded-lg bg-secondary/30 text-sm">
            {renderMarkdown(displayContent)}
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}

function AgentStatusIndicator({ agents, activeAgentId }: { agents: { id: string; name: string; purpose: string }[]; activeAgentId: string | null }) {
  return (
    <Card className="mt-4">
      <CardHeader className="py-3 px-4">
        <CardTitle className="text-xs uppercase tracking-wider text-muted-foreground">Agent Status</CardTitle>
      </CardHeader>
      <CardContent className="px-4 pb-3 pt-0 space-y-2">
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2 text-xs">
            <div className="w-2 h-2 rounded-full" style={{ background: activeAgentId === agent.id ? 'hsl(135, 94%, 60%)' : 'hsl(232, 16%, 28%)', boxShadow: activeAgentId === agent.id ? '0 0 6px hsl(135, 94%, 60%)' : 'none' }} />
            <span className="font-medium truncate flex-1">{agent.name}</span>
            <span className="text-muted-foreground truncate max-w-[120px]">{agent.purpose}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

// --- Screen Components ---

function DashboardScreen({
  registeredAgents,
  savedPolicies,
  communicationEvents,
  testResults,
  setActiveScreen,
}: {
  registeredAgents: RegisteredAgent[]
  savedPolicies: SavedPolicy[]
  communicationEvents: CommunicationEvent[]
  testResults: TestResult[]
  setActiveScreen: (s: string) => void
}) {
  const passedTests = testResults.filter(t => {
    const score = parseInt(t.score)
    return !isNaN(score) && score >= 70
  }).length
  const passRate = testResults.length > 0 ? Math.round((passedTests / testResults.length) * 100) : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">AgentMesh Protocol Management Overview</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard icon={<RiServerLine className="w-5 h-5" />} count={registeredAgents.length} label="Registered Agents" color="hsl(265, 89%, 72%)" />
        <MetricCard icon={<RiShieldCheckLine className="w-5 h-5" />} count={savedPolicies.length} label="Active Policies" color="hsl(135, 94%, 60%)" />
        <MetricCard icon={<RiMailLine className="w-5 h-5" />} count={communicationEvents.length} label="Messages Today" color="hsl(191, 97%, 70%)" />
        <MetricCard icon={<RiCheckDoubleLine className="w-5 h-5" />} count={passRate} label="Test Pass Rate %" color="hsl(326, 100%, 68%)" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Agent Registrations</CardTitle>
          </CardHeader>
          <CardContent>
            {registeredAgents.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No agents registered yet.</p>
            ) : (
              <div className="space-y-3">
                {registeredAgents.slice(-5).reverse().map((agent) => (
                  <div key={agent.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <div>
                      <p className="text-sm font-medium">{agent.name}</p>
                      <p className="text-xs text-muted-foreground">{agent.organization}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={agent.status} />
                      <span className="text-xs text-muted-foreground">{agent.createdAt}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Recent Communication Events</CardTitle>
          </CardHeader>
          <CardContent>
            {communicationEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No communication events recorded.</p>
            ) : (
              <div className="space-y-3">
                {communicationEvents.slice(-5).reverse().map((evt) => (
                  <div key={evt.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{evt.sender}</span>
                      <RiArrowRightSLine className="w-3 h-3 text-muted-foreground" />
                      <span className="text-sm font-medium">{evt.receiver}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={evt.status} />
                      <span className="text-xs text-muted-foreground">{evt.latency}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button onClick={() => setActiveScreen('registry')} className="transition-all duration-200 hover:shadow-lg" style={{ boxShadow: '0 0 12px hsl(265, 89%, 72%, 0.3)' }}>
          <RiAddLine className="w-4 h-4 mr-1" /> Register Agent
        </Button>
        <Button onClick={() => setActiveScreen('trust')} variant="secondary" className="transition-all duration-200 hover:shadow-lg">
          <RiShieldLine className="w-4 h-4 mr-1" /> Create Policy
        </Button>
        <Button onClick={() => setActiveScreen('sandbox')} variant="secondary" className="transition-all duration-200 hover:shadow-lg">
          <RiTestTubeLine className="w-4 h-4 mr-1" /> Run Test
        </Button>
      </div>
    </div>
  )
}

function AgentRegistryScreen({
  registeredAgents,
  setRegisteredAgents,
  setActiveAgentId,
}: {
  registeredAgents: RegisteredAgent[]
  setRegisteredAgents: React.Dispatch<React.SetStateAction<RegisteredAgent[]>>
  setActiveAgentId: React.Dispatch<React.SetStateAction<string | null>>
}) {
  const [showForm, setShowForm] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [filterOrg, setFilterOrg] = useState('all')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [generatedConfig, setGeneratedConfig] = useState<Record<string, any> | null>(null)
  const [selectedAgent, setSelectedAgent] = useState<RegisteredAgent | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    organization: '',
    endpoint: '',
    capabilities: '',
    authMethod: 'mTLS',
    description: '',
  })

  const orgs = Array.from(new Set(registeredAgents.map(a => a.organization)))

  const filtered = registeredAgents.filter(a => {
    const matchSearch = a.name.toLowerCase().includes(searchQuery.toLowerCase()) || a.organization.toLowerCase().includes(searchQuery.toLowerCase())
    const matchOrg = filterOrg === 'all' || a.organization === filterOrg
    return matchSearch && matchOrg
  })

  const handleGenerate = async () => {
    if (!formData.name || !formData.organization) {
      setError('Agent Name and Organization are required.')
      return
    }
    setLoading(true)
    setError('')
    setGeneratedConfig(null)
    setActiveAgentId(AGENT_IDS.ONBOARDING)

    const message = `Generate agent configuration for:
Agent Name: ${formData.name}
Organization: ${formData.organization}
Capabilities: ${formData.capabilities || 'General'}
Endpoints: ${formData.endpoint || 'Not specified'}
Auth Method: ${formData.authMethod}
Description: ${formData.description || 'Not specified'}`

    try {
      const result = await callAIAgent(message, AGENT_IDS.ONBOARDING)
      if (result.success) {
        const data = result?.response?.result ?? {}
        setGeneratedConfig(data)
        const newAgent: RegisteredAgent = {
          id: generateId(),
          name: formData.name,
          organization: formData.organization,
          capabilities: formData.capabilities.split(',').map(c => c.trim()).filter(Boolean),
          endpoint: formData.endpoint,
          authMethod: formData.authMethod,
          status: 'active',
          createdAt: new Date().toLocaleDateString(),
          configData: data,
        }
        setRegisteredAgents(prev => [...prev, newAgent])
        setFormData({ name: '', organization: '', endpoint: '', capabilities: '', authMethod: 'mTLS', description: '' })
      } else {
        setError(result?.error ?? 'Failed to generate agent configuration.')
      }
    } catch (e) {
      setError('An unexpected error occurred.')
    }
    setLoading(false)
    setActiveAgentId(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agent Registry</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage registered agents and their configurations</p>
        </div>
        <Button onClick={() => { setShowForm(!showForm); setGeneratedConfig(null); setSelectedAgent(null); }} style={{ boxShadow: '0 0 12px hsl(265, 89%, 72%, 0.3)' }}>
          {showForm ? <RiCloseLine className="w-4 h-4 mr-1" /> : <RiAddLine className="w-4 h-4 mr-1" />}
          {showForm ? 'Close' : 'Register New Agent'}
        </Button>
      </div>

      {showForm && (
        <Card className="border-primary/30" style={{ boxShadow: '0 0 30px hsl(265, 89%, 72%, 0.1)' }}>
          <CardHeader>
            <CardTitle className="text-base">Register New Agent</CardTitle>
            <CardDescription>Enter agent metadata to generate a protocol-compliant configuration</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="agent-name">Agent Name *</Label>
                <Input id="agent-name" placeholder="e.g., HealthDataBroker" value={formData.name} onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="org-name">Organization *</Label>
                <Input id="org-name" placeholder="e.g., HealthCorp" value={formData.organization} onChange={(e) => setFormData(prev => ({ ...prev, organization: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="endpoint">Endpoint URL</Label>
              <Input id="endpoint" placeholder="https://api.example.com/agent" value={formData.endpoint} onChange={(e) => setFormData(prev => ({ ...prev, endpoint: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="capabilities">Capabilities (comma-separated)</Label>
              <Input id="capabilities" placeholder="data-query, report-gen, analytics" value={formData.capabilities} onChange={(e) => setFormData(prev => ({ ...prev, capabilities: e.target.value }))} />
              {formData.capabilities && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {formData.capabilities.split(',').map((cap, i) => cap.trim() && (
                    <Badge key={i} variant="secondary" className="text-xs">{cap.trim()}</Badge>
                  ))}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label>Auth Method</Label>
              <Select value={formData.authMethod} onValueChange={(v) => setFormData(prev => ({ ...prev, authMethod: v }))}>
                <SelectTrigger><SelectValue placeholder="Select auth method" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="mTLS">mTLS (Mutual TLS)</SelectItem>
                  <SelectItem value="API Key">API Key</SelectItem>
                  <SelectItem value="DID-based">DID-based</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" placeholder="Describe the agent's purpose and behavior..." value={formData.description} onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))} rows={3} />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm p-3 rounded-lg" style={{ background: 'hsl(0, 100%, 62%, 0.1)', color: 'hsl(0, 100%, 62%)' }}>
                <RiAlertLine className="w-4 h-4 flex-shrink-0" /> {error}
              </div>
            )}

            <Button onClick={handleGenerate} disabled={loading} className="w-full" style={{ boxShadow: '0 0 12px hsl(265, 89%, 72%, 0.3)' }}>
              {loading ? <RiLoader4Line className="w-4 h-4 mr-1 animate-spin" /> : <RiCodeSLine className="w-4 h-4 mr-1" />}
              {loading ? 'Generating...' : 'Generate Agent Config'}
            </Button>

            {loading && <LoadingBar text="Generating protocol-compliant configuration..." />}
          </CardContent>

          {generatedConfig && (
            <CardContent className="pt-0 space-y-3">
              <div className="flex items-center gap-2 p-3 rounded-lg" style={{ background: 'hsl(135, 94%, 60%, 0.1)', color: 'hsl(135, 94%, 60%)' }}>
                <RiCheckLine className="w-4 h-4 flex-shrink-0" /> Configuration generated successfully!
              </div>
              {generatedConfig?.summary && (
                <div className="p-4 rounded-lg bg-secondary/30">
                  <h4 className="text-sm font-semibold mb-2">Summary</h4>
                  {renderMarkdown(String(generatedConfig.summary))}
                </div>
              )}
              <ResponseSection title="Agent Config" content={generatedConfig?.agent_config ?? ''} defaultOpen />
              <ResponseSection title="DID Document" content={generatedConfig?.did_document ?? ''} />
              <ResponseSection title="Capability Manifest" content={generatedConfig?.capability_manifest ?? ''} />
              <ResponseSection title="Auth Schema" content={generatedConfig?.auth_schema ?? ''} />
              <ResponseSection title="Endpoint Declarations" content={generatedConfig?.endpoint_declarations ?? ''} />
              <ResponseSection title="Registration Metadata" content={generatedConfig?.registration_metadata ?? ''} />
            </CardContent>
          )}
        </Card>
      )}

      {selectedAgent && (
        <Card className="border-primary/30">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">{selectedAgent.name} - Configuration</CardTitle>
              <CardDescription>{selectedAgent.organization}</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setSelectedAgent(null)}>
              <RiCloseLine className="w-4 h-4" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {selectedAgent.configData ? (
              <>
                {selectedAgent.configData?.summary && (
                  <div className="p-4 rounded-lg bg-secondary/30">
                    {renderMarkdown(String(selectedAgent.configData.summary))}
                  </div>
                )}
                <ResponseSection title="Agent Config" content={selectedAgent.configData?.agent_config ?? ''} defaultOpen />
                <ResponseSection title="DID Document" content={selectedAgent.configData?.did_document ?? ''} />
                <ResponseSection title="Capability Manifest" content={selectedAgent.configData?.capability_manifest ?? ''} />
                <ResponseSection title="Auth Schema" content={selectedAgent.configData?.auth_schema ?? ''} />
                <ResponseSection title="Endpoint Declarations" content={selectedAgent.configData?.endpoint_declarations ?? ''} />
                <ResponseSection title="Registration Metadata" content={selectedAgent.configData?.registration_metadata ?? ''} />
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No configuration data available for this agent.</p>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search agents..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
        </div>
        <Select value={filterOrg} onValueChange={setFilterOrg}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Filter by org" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Organizations</SelectItem>
            {orgs.map(org => <SelectItem key={org} value={org}>{org}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <RiServerLine className="w-10 h-10 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">No agents registered yet. Register your first agent to get started.</p>
              <Button variant="secondary" size="sm" className="mt-4" onClick={() => setShowForm(true)}>
                <RiAddLine className="w-4 h-4 mr-1" /> Register Agent
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left p-4 text-xs uppercase tracking-wider text-muted-foreground font-medium">Name</th>
                    <th className="text-left p-4 text-xs uppercase tracking-wider text-muted-foreground font-medium">Organization</th>
                    <th className="text-left p-4 text-xs uppercase tracking-wider text-muted-foreground font-medium">Capabilities</th>
                    <th className="text-left p-4 text-xs uppercase tracking-wider text-muted-foreground font-medium">Auth</th>
                    <th className="text-left p-4 text-xs uppercase tracking-wider text-muted-foreground font-medium">Status</th>
                    <th className="text-left p-4 text-xs uppercase tracking-wider text-muted-foreground font-medium">Created</th>
                    <th className="text-right p-4 text-xs uppercase tracking-wider text-muted-foreground font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((agent) => (
                    <tr key={agent.id} className="border-b border-border/50 hover:bg-secondary/20 transition-colors">
                      <td className="p-4 font-medium">{agent.name}</td>
                      <td className="p-4 text-muted-foreground">{agent.organization}</td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1">
                          {Array.isArray(agent.capabilities) && agent.capabilities.slice(0, 3).map((cap, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">{cap}</Badge>
                          ))}
                          {Array.isArray(agent.capabilities) && agent.capabilities.length > 3 && (
                            <Badge variant="outline" className="text-xs">+{agent.capabilities.length - 3}</Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-muted-foreground text-xs">{agent.authMethod}</td>
                      <td className="p-4"><StatusBadge status={agent.status} /></td>
                      <td className="p-4 text-muted-foreground text-xs">{agent.createdAt}</td>
                      <td className="p-4 text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" onClick={() => setSelectedAgent(agent)} className="h-8 w-8 p-0">
                            <RiEyeLine className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => setRegisteredAgents(prev => prev.filter(a => a.id !== agent.id))} className="h-8 w-8 p-0 text-destructive hover:text-destructive">
                            <RiDeleteBinLine className="w-4 h-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function TrustPoliciesScreen({
  savedPolicies,
  setSavedPolicies,
  setActiveAgentId,
}: {
  savedPolicies: SavedPolicy[]
  setSavedPolicies: React.Dispatch<React.SetStateAction<SavedPolicy[]>>
  setActiveAgentId: React.Dispatch<React.SetStateAction<string | null>>
}) {
  const [policyInput, setPolicyInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [generatedPolicy, setGeneratedPolicy] = useState<Record<string, any> | null>(null)
  const [policyName, setPolicyName] = useState('')
  const [policyScope, setPolicyScope] = useState('')
  const [selectedPolicy, setSelectedPolicy] = useState<SavedPolicy | null>(null)

  const handleGenerate = async () => {
    if (!policyInput.trim()) {
      setError('Please describe the trust policy rules.')
      return
    }
    setLoading(true)
    setError('')
    setGeneratedPolicy(null)
    setActiveAgentId(AGENT_IDS.TRUST_POLICY)

    try {
      const result = await callAIAgent(policyInput, AGENT_IDS.TRUST_POLICY)
      if (result.success) {
        const data = result?.response?.result ?? {}
        setGeneratedPolicy(data)
      } else {
        setError(result?.error ?? 'Failed to generate policy.')
      }
    } catch (e) {
      setError('An unexpected error occurred.')
    }
    setLoading(false)
    setActiveAgentId(null)
  }

  const handleSave = () => {
    if (!policyName.trim()) return
    const newPolicy: SavedPolicy = {
      id: generateId(),
      name: policyName,
      scope: policyScope || 'General',
      status: 'draft',
      lastModified: new Date().toLocaleDateString(),
      policyData: generatedPolicy ?? undefined,
    }
    setSavedPolicies(prev => [...prev, newPolicy])
    setPolicyName('')
    setPolicyScope('')
    setGeneratedPolicy(null)
    setPolicyInput('')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Trust & Policies</h1>
        <p className="text-sm text-muted-foreground mt-1">Define and manage inter-agent trust rules and access policies</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Saved Policies</h3>
          {savedPolicies.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center py-8">
                <RiShieldLine className="w-8 h-8 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground text-center">No policies saved yet. Generate your first trust policy.</p>
              </CardContent>
            </Card>
          ) : (
            <ScrollArea className="h-[600px]">
              <div className="space-y-3 pr-3">
                {savedPolicies.map((policy) => (
                  <Card key={policy.id} className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${selectedPolicy?.id === policy.id ? 'border-primary' : ''}`} onClick={() => setSelectedPolicy(policy)} style={selectedPolicy?.id === policy.id ? { boxShadow: '0 0 15px hsl(265, 89%, 72%, 0.2)' } : {}}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium truncate">{policy.name}</h4>
                        <StatusBadge status={policy.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">{policy.scope}</p>
                      <p className="text-xs text-muted-foreground mt-1">{policy.lastModified}</p>
                      <div className="flex gap-1 mt-2">
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={(e) => { e.stopPropagation(); setSavedPolicies(prev => prev.map(p => p.id === policy.id ? { ...p, status: p.status === 'active' ? 'draft' : 'active' } : p)) }}>
                          {policy.status === 'active' ? 'Set Draft' : 'Activate'}
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); setSavedPolicies(prev => prev.filter(p => p.id !== policy.id)); if (selectedPolicy?.id === policy.id) setSelectedPolicy(null) }}>
                          <RiDeleteBinLine className="w-3 h-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>

        <div className="lg:col-span-2 space-y-4">
          {selectedPolicy ? (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base">{selectedPolicy.name}</CardTitle>
                    <CardDescription>{selectedPolicy.scope} -- {selectedPolicy.status}</CardDescription>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setSelectedPolicy(null)}>
                    <RiCloseLine className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {selectedPolicy.policyData ? (
                  <>
                    {selectedPolicy.policyData?.summary && (
                      <div className="p-4 rounded-lg bg-secondary/30">
                        {renderMarkdown(String(selectedPolicy.policyData.summary))}
                      </div>
                    )}
                    <ResponseSection title="Policy Document" content={selectedPolicy.policyData?.policy_document ?? ''} defaultOpen />
                    <ResponseSection title="Trust Rules" content={selectedPolicy.policyData?.trust_rules ?? ''} />
                    <ResponseSection title="Auth Requirements" content={selectedPolicy.policyData?.auth_requirements ?? ''} />
                    <ResponseSection title="Permissions" content={selectedPolicy.policyData?.permissions ?? ''} />
                    <ResponseSection title="Rate Limits" content={selectedPolicy.policyData?.rate_limits ?? ''} />
                    <ResponseSection title="Enforcement Actions" content={selectedPolicy.policyData?.enforcement_actions ?? ''} />
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">No policy details available.</p>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle className="text-base">Create Trust Policy</CardTitle>
                <CardDescription>Describe your trust rules in natural language</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea placeholder="e.g., Allow agents from HealthCorp to access only read endpoints of Org-B's inventory agents with mutual TLS required. Rate limit to 1000 requests per hour. Block any agent without a valid DID document..." value={policyInput} onChange={(e) => setPolicyInput(e.target.value)} rows={6} className="font-mono text-sm" />

                {error && (
                  <div className="flex items-center gap-2 text-sm p-3 rounded-lg" style={{ background: 'hsl(0, 100%, 62%, 0.1)', color: 'hsl(0, 100%, 62%)' }}>
                    <RiAlertLine className="w-4 h-4 flex-shrink-0" /> {error}
                  </div>
                )}

                <Button onClick={handleGenerate} disabled={loading} className="w-full" style={{ boxShadow: '0 0 12px hsl(265, 89%, 72%, 0.3)' }}>
                  {loading ? <RiLoader4Line className="w-4 h-4 mr-1 animate-spin" /> : <RiShieldLine className="w-4 h-4 mr-1" />}
                  {loading ? 'Generating...' : 'Generate Policy'}
                </Button>

                {loading && <LoadingBar text="Generating trust policy document..." />}

                {generatedPolicy && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 p-3 rounded-lg" style={{ background: 'hsl(135, 94%, 60%, 0.1)', color: 'hsl(135, 94%, 60%)' }}>
                      <RiCheckLine className="w-4 h-4 flex-shrink-0" /> Policy generated successfully!
                    </div>

                    {generatedPolicy?.summary && (
                      <div className="p-4 rounded-lg bg-secondary/30">
                        <h4 className="text-sm font-semibold mb-2">Summary</h4>
                        {renderMarkdown(String(generatedPolicy.summary))}
                      </div>
                    )}

                    <ResponseSection title="Policy Document" content={generatedPolicy?.policy_document ?? ''} defaultOpen />
                    <ResponseSection title="Trust Rules" content={generatedPolicy?.trust_rules ?? ''} />
                    <ResponseSection title="Auth Requirements" content={generatedPolicy?.auth_requirements ?? ''} />
                    <ResponseSection title="Permissions" content={generatedPolicy?.permissions ?? ''} />
                    <ResponseSection title="Rate Limits" content={generatedPolicy?.rate_limits ?? ''} />
                    <ResponseSection title="Enforcement Actions" content={generatedPolicy?.enforcement_actions ?? ''} />

                    <div className="border-t border-border pt-4 space-y-3">
                      <h4 className="text-sm font-semibold">Save Policy</h4>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <Label htmlFor="policy-name" className="text-xs">Policy Name *</Label>
                          <Input id="policy-name" placeholder="e.g., HealthCorp Access Policy" value={policyName} onChange={(e) => setPolicyName(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="policy-scope" className="text-xs">Scope</Label>
                          <Input id="policy-scope" placeholder="e.g., Cross-org data sharing" value={policyScope} onChange={(e) => setPolicyScope(e.target.value)} />
                        </div>
                      </div>
                      <Button onClick={handleSave} disabled={!policyName.trim()} variant="secondary" className="w-full">
                        <RiCheckLine className="w-4 h-4 mr-1" /> Save Policy
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function MessageMonitorScreen({
  communicationEvents,
  setCommunicationEvents,
  setActiveAgentId,
}: {
  communicationEvents: CommunicationEvent[]
  setCommunicationEvents: React.Dispatch<React.SetStateAction<CommunicationEvent[]>>
  setActiveAgentId: React.Dispatch<React.SetStateAction<string | null>>
}) {
  const [timeRange, setTimeRange] = useState('24h')
  const [logInput, setLogInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [analysisResult, setAnalysisResult] = useState<Record<string, any> | null>(null)

  const handleAnalyze = async () => {
    if (!logInput.trim()) {
      setError('Please paste communication logs to analyze.')
      return
    }
    setLoading(true)
    setError('')
    setAnalysisResult(null)
    setActiveAgentId(AGENT_IDS.COMMUNICATION)

    try {
      const result = await callAIAgent(logInput, AGENT_IDS.COMMUNICATION)
      if (result.success) {
        const data = result?.response?.result ?? {}
        setAnalysisResult(data)
      } else {
        setError(result?.error ?? 'Failed to analyze communication logs.')
      }
    } catch (e) {
      setError('An unexpected error occurred.')
    }
    setLoading(false)
    setActiveAgentId(null)
  }

  const healthScore = analysisResult?.health_score
  const parsedScore = healthScore ? parseInt(String(healthScore).replace(/[^0-9]/g, '')) : null
  const scoreColor = parsedScore !== null
    ? parsedScore >= 80 ? 'hsl(135, 94%, 60%)' : parsedScore >= 50 ? 'hsl(31, 100%, 65%)' : 'hsl(0, 100%, 62%)'
    : 'hsl(232, 16%, 28%)'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Message Monitor</h1>
        <p className="text-sm text-muted-foreground mt-1">Monitor and analyze agent-to-agent communications</p>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex gap-1">
          {['1h', '24h', '7d', 'custom'].map(range => (
            <Button key={range} variant={timeRange === range ? 'default' : 'secondary'} size="sm" onClick={() => setTimeRange(range)} className="text-xs">
              {range === '1h' ? 'Last Hour' : range === '24h' ? 'Last 24h' : range === '7d' ? 'Last 7d' : 'Custom'}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Communication Timeline</h3>
          <Card>
            <CardContent className="p-0">
              {communicationEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <RiWifiLine className="w-8 h-8 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground text-center">No communication events recorded. Analyze logs to add events.</p>
                </div>
              ) : (
                <ScrollArea className="h-[500px]">
                  <div className="divide-y divide-border/50">
                    {communicationEvents.slice().reverse().map((evt) => (
                      <div key={evt.id} className="p-4 hover:bg-secondary/20 transition-colors">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{evt.sender}</span>
                            <RiArrowRightSLine className="w-3 h-3 text-muted-foreground" />
                            <span className="text-sm font-medium">{evt.receiver}</span>
                          </div>
                          <StatusBadge status={evt.status} />
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <Badge variant="outline" className="text-xs">{evt.messageType}</Badge>
                          <span className="text-xs text-muted-foreground flex items-center gap-1"><RiTimeLine className="w-3 h-3" />{evt.timestamp}</span>
                          <span className="text-xs text-muted-foreground">{evt.latency}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Log Analysis</h3>
          <Card>
            <CardContent className="p-4 space-y-4">
              <Textarea placeholder="Paste raw communication logs here for analysis. Include timestamps, message types, sender/receiver information, and any error codes..." value={logInput} onChange={(e) => setLogInput(e.target.value)} rows={8} className="font-mono text-xs" />

              {error && (
                <div className="flex items-center gap-2 text-sm p-3 rounded-lg" style={{ background: 'hsl(0, 100%, 62%, 0.1)', color: 'hsl(0, 100%, 62%)' }}>
                  <RiAlertLine className="w-4 h-4 flex-shrink-0" /> {error}
                </div>
              )}

              <Button onClick={handleAnalyze} disabled={loading} className="w-full" style={{ boxShadow: '0 0 12px hsl(265, 89%, 72%, 0.3)' }}>
                {loading ? <RiLoader4Line className="w-4 h-4 mr-1 animate-spin" /> : <RiWifiLine className="w-4 h-4 mr-1" />}
                {loading ? 'Analyzing...' : 'Analyze Communication'}
              </Button>

              {loading && <LoadingBar text="Analyzing communication logs..." />}
            </CardContent>
          </Card>

          {analysisResult && (
            <Card style={{ boxShadow: `0 0 20px ${scoreColor}20` }}>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Analysis Results</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {parsedScore !== null && (
                  <div className="flex items-center justify-center p-6 rounded-lg bg-secondary/30">
                    <div className="text-center">
                      <p className="text-5xl font-bold" style={{ color: scoreColor }}>{parsedScore}</p>
                      <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">Health Score</p>
                    </div>
                  </div>
                )}
                {!parsedScore && analysisResult?.health_score && (
                  <div className="p-4 rounded-lg bg-secondary/30">
                    <h4 className="text-sm font-semibold mb-2">Health Score</h4>
                    {renderMarkdown(String(analysisResult.health_score))}
                  </div>
                )}

                {analysisResult?.communication_summary && (
                  <div className="p-4 rounded-lg bg-secondary/30">
                    <h4 className="text-sm font-semibold mb-2">Communication Summary</h4>
                    {renderMarkdown(String(analysisResult.communication_summary))}
                  </div>
                )}

                <ResponseSection title="Anomalies" content={analysisResult?.anomalies ?? ''} defaultOpen />
                <ResponseSection title="Latency Analysis" content={analysisResult?.latency_analysis ?? ''} />
                <ResponseSection title="Protocol Violations" content={analysisResult?.protocol_violations ?? ''} />
                <ResponseSection title="Message Format Issues" content={analysisResult?.message_format_issues ?? ''} />
                <ResponseSection title="Optimization Recommendations" content={analysisResult?.optimization_recommendations ?? ''} />

                {analysisResult?.summary && (
                  <div className="p-4 rounded-lg bg-secondary/30">
                    <h4 className="text-sm font-semibold mb-2">Summary</h4>
                    {renderMarkdown(String(analysisResult.summary))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function SandboxScreen({
  testResults,
  setTestResults,
  setActiveAgentId,
}: {
  testResults: TestResult[]
  setTestResults: React.Dispatch<React.SetStateAction<TestResult[]>>
  setActiveAgentId: React.Dispatch<React.SetStateAction<string | null>>
}) {
  const [agentAConfig, setAgentAConfig] = useState('')
  const [agentBConfig, setAgentBConfig] = useState('')
  const [scenarios, setScenarios] = useState<Record<string, boolean>>({
    discovery: false,
    handshake: false,
    messageExchange: false,
    policyEnforcement: false,
    errorHandling: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [testResult, setTestResult] = useState<Record<string, any> | null>(null)

  const selectedScenarios = Object.entries(scenarios).filter(([, v]) => v).map(([k]) => k)

  const handleRunTest = async () => {
    if (!agentAConfig.trim() || !agentBConfig.trim()) {
      setError('Please provide configurations for both Agent A and Agent B.')
      return
    }
    if (selectedScenarios.length === 0) {
      setError('Please select at least one test scenario.')
      return
    }
    setLoading(true)
    setError('')
    setTestResult(null)
    setActiveAgentId(AGENT_IDS.PROTOCOL_TEST)

    const scenarioLabels: Record<string, string> = {
      discovery: 'Discovery',
      handshake: 'Handshake',
      messageExchange: 'Message Exchange',
      policyEnforcement: 'Policy Enforcement',
      errorHandling: 'Error Handling',
    }

    const message = `Run interoperability test between two agents.

Agent A Configuration:
${agentAConfig}

Agent B Configuration:
${agentBConfig}

Test Scenarios: ${selectedScenarios.map(s => scenarioLabels[s] || s).join(', ')}

Please validate handshake flow, message schema compliance, trust policy enforcement, and interoperability.`

    try {
      const result = await callAIAgent(message, AGENT_IDS.PROTOCOL_TEST)
      if (result.success) {
        const data = result?.response?.result ?? {}
        setTestResult(data)
        const newTest: TestResult = {
          id: generateId(),
          agentA: 'Agent A',
          agentB: 'Agent B',
          scenarios: selectedScenarios,
          score: String(data?.compatibility_score ?? 'N/A'),
          timestamp: new Date().toLocaleString(),
          resultData: data,
        }
        setTestResults(prev => [...prev, newTest])
      } else {
        setError(result?.error ?? 'Failed to run protocol test.')
      }
    } catch (e) {
      setError('An unexpected error occurred.')
    }
    setLoading(false)
    setActiveAgentId(null)
  }

  const compScore = testResult?.compatibility_score
  const parsedCompScore = compScore ? parseInt(String(compScore).replace(/[^0-9]/g, '')) : null
  const compColor = parsedCompScore !== null
    ? parsedCompScore >= 80 ? 'hsl(135, 94%, 60%)' : parsedCompScore >= 50 ? 'hsl(31, 100%, 65%)' : 'hsl(0, 100%, 62%)'
    : 'hsl(232, 16%, 28%)'

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Protocol Sandbox</h1>
        <p className="text-sm text-muted-foreground mt-1">Test agent interoperability and protocol compliance</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: 'hsl(265, 89%, 72%)' }} />
              Agent A Configuration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea placeholder='{"agent_name": "HealthDataBroker", "organization": "HealthCorp", "capabilities": ["data-query"], "auth": "mTLS", "endpoint": "https://api.healthcorp.com/agent"}' value={agentAConfig} onChange={(e) => setAgentAConfig(e.target.value)} rows={8} className="font-mono text-xs" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: 'hsl(191, 97%, 70%)' }} />
              Agent B Configuration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea placeholder='{"agent_name": "InventoryManager", "organization": "RetailOrg", "capabilities": ["inventory-check"], "auth": "API Key", "endpoint": "https://api.retailorg.com/agent"}' value={agentBConfig} onChange={(e) => setAgentBConfig(e.target.value)} rows={8} className="font-mono text-xs" />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-sm">Test Scenarios</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {[
              { key: 'discovery', label: 'Discovery' },
              { key: 'handshake', label: 'Handshake' },
              { key: 'messageExchange', label: 'Message Exchange' },
              { key: 'policyEnforcement', label: 'Policy Enforcement' },
              { key: 'errorHandling', label: 'Error Handling' },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 cursor-pointer">
                <Checkbox checked={scenarios[key]} onCheckedChange={(checked) => setScenarios(prev => ({ ...prev, [key]: checked === true }))} />
                <span className="text-sm">{label}</span>
              </label>
            ))}
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="flex items-center gap-2 text-sm p-3 rounded-lg" style={{ background: 'hsl(0, 100%, 62%, 0.1)', color: 'hsl(0, 100%, 62%)' }}>
          <RiAlertLine className="w-4 h-4 flex-shrink-0" /> {error}
        </div>
      )}

      <Button onClick={handleRunTest} disabled={loading} className="w-full" size="lg" style={{ boxShadow: '0 0 12px hsl(265, 89%, 72%, 0.3)' }}>
        {loading ? <RiLoader4Line className="w-4 h-4 mr-2 animate-spin" /> : <RiPlayLine className="w-4 h-4 mr-2" />}
        {loading ? 'Running Test Simulation...' : 'Run Test'}
      </Button>

      {loading && <LoadingBar text="Running protocol test simulation..." />}

      {testResult && (
        <Card style={{ boxShadow: `0 0 20px ${compColor}20` }}>
          <CardHeader>
            <CardTitle className="text-base">Test Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {parsedCompScore !== null && (
              <div className="flex items-center justify-center p-6 rounded-lg bg-secondary/30">
                <div className="text-center">
                  <p className="text-5xl font-bold" style={{ color: compColor }}>{parsedCompScore}</p>
                  <p className="text-xs text-muted-foreground mt-1 uppercase tracking-wider">Compatibility Score</p>
                </div>
              </div>
            )}
            {!parsedCompScore && testResult?.compatibility_score && (
              <div className="p-4 rounded-lg bg-secondary/30">
                <h4 className="text-sm font-semibold mb-2">Compatibility Score</h4>
                {renderMarkdown(String(testResult.compatibility_score))}
              </div>
            )}

            {testResult?.summary && (
              <div className="p-4 rounded-lg bg-secondary/30">
                <h4 className="text-sm font-semibold mb-2">Summary</h4>
                {renderMarkdown(String(testResult.summary))}
              </div>
            )}

            <ResponseSection title="Step Trace" content={testResult?.step_trace ?? ''} defaultOpen />
            <ResponseSection title="Handshake Validation" content={testResult?.handshake_validation ?? ''} />
            <ResponseSection title="Schema Compliance" content={testResult?.schema_compliance ?? ''} />
            <ResponseSection title="Policy Enforcement" content={testResult?.policy_enforcement ?? ''} />
            <ResponseSection title="Failure Points" content={testResult?.failure_points ?? ''} />
            <ResponseSection title="Interoperability Assessment" content={testResult?.interoperability_assessment ?? ''} />
          </CardContent>
        </Card>
      )}

      {testResults.length > 0 && (
        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm">Test History</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50">
              {testResults.slice().reverse().map((tr) => (
                <div key={tr.id} className="p-4 flex items-center justify-between hover:bg-secondary/20 transition-colors">
                  <div>
                    <p className="text-sm font-medium">{tr.agentA} vs {tr.agentB}</p>
                    <div className="flex gap-1 mt-1">
                      {Array.isArray(tr.scenarios) && tr.scenarios.map((s, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{tr.score}</p>
                    <p className="text-xs text-muted-foreground">{tr.timestamp}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// --- Error Boundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Main Page ---
export default function Page() {
  const [activeScreen, setActiveScreen] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleDataOn, setSampleDataOn] = useState(false)

  const [registeredAgents, setRegisteredAgents] = useState<RegisteredAgent[]>([])
  const [savedPolicies, setSavedPolicies] = useState<SavedPolicy[]>([])
  const [communicationEvents, setCommunicationEvents] = useState<CommunicationEvent[]>([])
  const [testResults, setTestResults] = useState<TestResult[]>([])

  // Sample data seed
  useEffect(() => {
    if (sampleDataOn) {
      setRegisteredAgents([
        { id: 's1', name: 'HealthDataBroker', organization: 'HealthCorp', capabilities: ['data-query', 'report-gen'], endpoint: 'https://api.healthcorp.com/agent', authMethod: 'mTLS', status: 'active', createdAt: '02/20/2026' },
        { id: 's2', name: 'InventoryManager', organization: 'RetailOrg', capabilities: ['inventory-check', 'supply-chain'], endpoint: 'https://api.retailorg.com/agent', authMethod: 'API Key', status: 'active', createdAt: '02/19/2026' },
        { id: 's3', name: 'FinanceAnalyzer', organization: 'FinTech Inc', capabilities: ['risk-analysis', 'portfolio-mgmt', 'compliance'], endpoint: 'https://api.fintech.com/agent', authMethod: 'DID-based', status: 'pending', createdAt: '02/18/2026' },
      ])
      setSavedPolicies([
        { id: 'sp1', name: 'HealthCorp Data Access', scope: 'Cross-org data sharing', status: 'active', lastModified: '02/20/2026' },
        { id: 'sp2', name: 'RetailOrg Rate Limiting', scope: 'API rate control', status: 'draft', lastModified: '02/19/2026' },
      ])
      setCommunicationEvents([
        { id: 'ce1', sender: 'HealthDataBroker', receiver: 'FinanceAnalyzer', messageType: 'DATA_REQUEST', timestamp: '14:23:10', latency: '45ms', status: 'success' },
        { id: 'ce2', sender: 'InventoryManager', receiver: 'HealthDataBroker', messageType: 'HANDSHAKE', timestamp: '14:20:05', latency: '120ms', status: 'success' },
        { id: 'ce3', sender: 'FinanceAnalyzer', receiver: 'InventoryManager', messageType: 'POLICY_CHECK', timestamp: '14:15:30', latency: '2100ms', status: 'timeout' },
        { id: 'ce4', sender: 'HealthDataBroker', receiver: 'InventoryManager', messageType: 'AUTH_VERIFY', timestamp: '14:10:22', latency: '89ms', status: 'failed' },
        { id: 'ce5', sender: 'InventoryManager', receiver: 'FinanceAnalyzer', messageType: 'DATA_RESPONSE', timestamp: '14:05:15', latency: '67ms', status: 'success' },
      ])
      setTestResults([
        { id: 'tr1', agentA: 'HealthDataBroker', agentB: 'InventoryManager', scenarios: ['handshake', 'messageExchange'], score: '87', timestamp: '02/20/2026 14:00' },
        { id: 'tr2', agentA: 'FinanceAnalyzer', agentB: 'HealthDataBroker', scenarios: ['discovery', 'policyEnforcement'], score: '92', timestamp: '02/19/2026 10:30' },
      ])
    } else {
      setRegisteredAgents([])
      setSavedPolicies([])
      setCommunicationEvents([])
      setTestResults([])
    }
  }, [sampleDataOn])

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <RiDashboardLine className="w-5 h-5" /> },
    { id: 'registry', label: 'Agent Registry', icon: <RiServerLine className="w-5 h-5" /> },
    { id: 'trust', label: 'Trust & Policies', icon: <RiShieldLine className="w-5 h-5" /> },
    { id: 'monitor', label: 'Message Monitor', icon: <RiWifiLine className="w-5 h-5" /> },
    { id: 'sandbox', label: 'Sandbox', icon: <RiTestTubeLine className="w-5 h-5" /> },
  ]

  const agentList = [
    { id: AGENT_IDS.ONBOARDING, name: 'Onboarding Agent', purpose: 'Config generation' },
    { id: AGENT_IDS.TRUST_POLICY, name: 'Trust Policy Agent', purpose: 'Policy creation' },
    { id: AGENT_IDS.COMMUNICATION, name: 'Comm. Analyst', purpose: 'Log analysis' },
    { id: AGENT_IDS.PROTOCOL_TEST, name: 'Protocol Tester', purpose: 'Interop testing' },
  ]

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground font-sans flex" >
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r transition-all duration-300 ${sidebarCollapsed ? 'w-16' : 'w-60'}`} style={{ background: 'hsl(231, 18%, 12%)', borderColor: 'hsl(232, 16%, 22%)' }}>
          {/* Logo */}
          <div className={`flex items-center gap-3 px-4 py-5 border-b ${sidebarCollapsed ? 'justify-center' : ''}`} style={{ borderColor: 'hsl(232, 16%, 22%)' }}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'hsl(265, 89%, 72%, 0.2)', boxShadow: '0 0 12px hsl(265, 89%, 72%, 0.3)' }}>
              <RiShareLine className="w-4 h-4" style={{ color: 'hsl(265, 89%, 72%)' }} />
            </div>
            {!sidebarCollapsed && <span className="font-bold text-lg tracking-tight" style={{ letterSpacing: '-0.01em' }}>AgentMesh</span>}
          </div>

          {/* Nav */}
          <nav className="flex-1 py-4 px-2 space-y-1">
            {navItems.map(item => {
              const isActive = activeScreen === item.id
              return (
                <button key={item.id} onClick={() => setActiveScreen(item.id)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 text-sm ${isActive ? 'font-medium' : 'opacity-70 hover:opacity-100'} ${sidebarCollapsed ? 'justify-center' : ''}`} style={isActive ? { background: 'hsl(265, 89%, 72%, 0.15)', color: 'hsl(265, 89%, 72%)', boxShadow: '0 0 15px hsl(265, 89%, 72%, 0.1)' } : {}}>
                  {item.icon}
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              )
            })}
          </nav>

          {/* Collapse */}
          <div className="p-2 border-t" style={{ borderColor: 'hsl(232, 16%, 22%)' }}>
            <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg hover:bg-secondary/30 transition-colors text-sm text-muted-foreground">
              {sidebarCollapsed ? <RiArrowRightSLine className="w-4 h-4" /> : <><RiArrowLeftSLine className="w-4 h-4" /><span>Collapse</span></>}
            </button>
          </div>
        </aside>

        {/* Main */}
        <main className={`flex-1 transition-all duration-300 ${sidebarCollapsed ? 'ml-16' : 'ml-60'}`}>
          {/* Header bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-3 border-b bg-background/80 backdrop-blur-lg" style={{ borderColor: 'hsl(232, 16%, 28%)' }}>
            <div className="flex items-center gap-3">
              <button onClick={() => setSidebarCollapsed(!sidebarCollapsed)} className="lg:hidden p-2 rounded-lg hover:bg-secondary/30">
                <RiMenuLine className="w-5 h-5" />
              </button>
              <h2 className="text-sm font-medium text-muted-foreground capitalize">{navItems.find(n => n.id === activeScreen)?.label ?? 'Dashboard'}</h2>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
              <Switch id="sample-toggle" checked={sampleDataOn} onCheckedChange={setSampleDataOn} />
            </div>
          </header>

          {/* Content */}
          <div className="p-6 max-w-7xl mx-auto">
            {activeScreen === 'dashboard' && (
              <DashboardScreen registeredAgents={registeredAgents} savedPolicies={savedPolicies} communicationEvents={communicationEvents} testResults={testResults} setActiveScreen={setActiveScreen} />
            )}
            {activeScreen === 'registry' && (
              <AgentRegistryScreen registeredAgents={registeredAgents} setRegisteredAgents={setRegisteredAgents} setActiveAgentId={setActiveAgentId} />
            )}
            {activeScreen === 'trust' && (
              <TrustPoliciesScreen savedPolicies={savedPolicies} setSavedPolicies={setSavedPolicies} setActiveAgentId={setActiveAgentId} />
            )}
            {activeScreen === 'monitor' && (
              <MessageMonitorScreen communicationEvents={communicationEvents} setCommunicationEvents={setCommunicationEvents} setActiveAgentId={setActiveAgentId} />
            )}
            {activeScreen === 'sandbox' && (
              <SandboxScreen testResults={testResults} setTestResults={setTestResults} setActiveAgentId={setActiveAgentId} />
            )}

            {/* Agent Status */}
            <AgentStatusIndicator agents={agentList} activeAgentId={activeAgentId} />
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
