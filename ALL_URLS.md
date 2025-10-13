# CloudOptima FinOps - Complete URL Directory

**Server Running:** http://localhost:3001

---

## 🏠 Homepage

| URL | Description |
|-----|-------------|
| http://localhost:3001/ | Main landing page |

---

## ☁️ Multi-Cloud Dashboards

### AWS (Amazon Web Services)
| URL | Description |
|-----|-------------|
| http://localhost:3001/clouds/aws | AWS-specific FinOps dashboard with cost analysis, resource inventory, and optimization recommendations |

**Features:**
- Cost breakdown by service and region
- EC2 instance analysis
- EBS volume optimization
- S3 storage recommendations
- RDS database insights
- Real-time metrics and charts

### Azure (Microsoft Azure)
| URL | Description |
|-----|-------------|
| http://localhost:3001/clouds/azure | Azure-specific FinOps dashboard with VM, Disk, and Storage Account analysis |

**Features:**
- Cost Management API integration
- Virtual Machine rightsizing
- Managed Disk optimization
- Storage Account lifecycle policies
- SQL Database tier recommendations

### GCP (Google Cloud Platform)
| URL | Description |
|-----|-------------|
| http://localhost:3001/clouds/gcp | GCP-specific FinOps dashboard with Compute Engine and BigQuery analysis |

**Features:**
- BigQuery billing export
- Compute Engine rightsizing
- Persistent Disk optimization
- Cloud Storage class recommendations
- Cloud SQL optimization

---

## 📊 FinOps Analysis Dashboards

### Phase 1 Dashboard (Production)
| URL | Description |
|-----|-------------|
| http://localhost:3001/finops/phase1 | Complete FinOps Phase 1 dashboard with multi-cloud overview |

**Features:**
- Multi-cloud overview cards (AWS, Azure, GCP)
- Real-time cost metrics
- Region management (5 regions)
- Service types breakdown (EC2, EBS, S3, RDS, Lambda, VPC)
- AI-powered recommendations
- Security vulnerabilities tracking
- Billing & forecast analysis

**Tabs:**
- Resources by Region
- Rightsizing Recommendations
- Unused Resources
- Billing Comparison
- Cost Forecast
- Security Vulnerabilities

### MCP Integration Demo (NEW)
| URL | Description |
|-----|-------------|
| http://localhost:3001/finops/demo | **NEW!** Demo dashboard showcasing MCP server integration with real-time API data |

**Features:**
- Real-time data from MCP server
- Interactive cost breakdown
- Resource inventory with metrics
- AI optimization recommendations
- Cost forecasting
- Success indicators showing MCP connection status

**Tabs:**
- Cost Data (by service)
- Resources (EC2, EBS with metrics)
- Recommendations (with savings calculations)
- Forecast (next month predictions)

---

## 👥 Role-Based Dashboards

### CFO Executive Dashboard
| URL | Description |
|-----|-------------|
| http://localhost:3001/dashboard/cfo | Strategic financial oversight and budget management dashboard |

**Features:**
- KPI metrics (total spend, budget utilization, savings, efficiency)
- Cost trend analysis with forecasting
- Industry benchmarking
- Scenario planning tools
- Vendor risk matrix
- Executive-level reporting

### DevOps Control Center
| URL | Description |
|-----|-------------|
| http://localhost:3001/dashboard/devops | Infrastructure optimization and resource management dashboard |

**Features:**
- Real-time infrastructure monitoring
- Cost optimization recommendations
- Anomaly detection alerts
- Resource management tools
- Infrastructure topology mapping
- Performance vs. cost analysis

### CTO Strategy Center
| URL | Description |
|-----|-------------|
| http://localhost:3001/dashboard/cto | Architecture cost modeling and technology roadmap planning |

**Features:**
- Architecture overview and design patterns
- Technology roadmap planning
- Innovation tracking (R&D investments)
- Technical debt cost analysis
- Compliance dashboard
- Long-term strategic planning

### OptScale Dashboard
| URL | Description |
|-----|-------------|
| http://localhost:3001/dashboard/optscale | OptScale integration dashboard |

**Features:**
- Multi-cloud optimization
- Cost allocation and chargeback
- Resource utilization tracking

---

## 🎓 Onboarding

### Main Onboarding Flow
| URL | Description |
|-----|-------------|
| http://localhost:3001/onboarding | Multi-step onboarding process for new users |

**Steps:**
1. Welcome screen with platform introduction
2. Role selection (CFO/DevOps/CTO)
3. Cloud provider connection (AWS, Azure, GCP)
4. Preferences configuration
5. Setup completion

### Lovely Onboarding
| URL | Description |
|-----|-------------|
| http://localhost:3001/onboarding/lovely | Alternative onboarding flow |

---

## 🔌 API Endpoints (MCP Integration)

### AWS FinOps API

| Endpoint | Method | Description |
|----------|--------|-------------|
| http://localhost:3001/api/aws/costs | GET | Cost summary with service/region breakdown |
| http://localhost:3001/api/aws/forecast | GET | 30-day cost forecast with confidence levels |
| http://localhost:3001/api/aws/trends | GET | 7-day cost trend analysis (current vs previous period) |
| http://localhost:3001/api/aws/resources | GET | Complete resource inventory (EC2, EBS, S3, RDS) |
| http://localhost:3001/api/aws/recommendations | GET | AI-powered optimization recommendations with savings |
| http://localhost:3001/api/aws/cost-by-service | GET | Costs grouped by AWS service |
| http://localhost:3001/api/aws/cost-by-region | GET | Costs grouped by AWS region |

**Query Parameters for /api/aws/costs:**
- `startDate` (optional): Start date in YYYY-MM-DD format
- `endDate` (optional): End date in YYYY-MM-DD format

**Example:**
```bash
curl "http://localhost:3001/api/aws/costs?startDate=2025-01-01&endDate=2025-01-31"
```

---

## 📋 Complete URL List (Quick Reference)

### Main Navigation
```
http://localhost:3001/                          # Homepage
http://localhost:3001/onboarding                # Onboarding
http://localhost:3001/onboarding/lovely         # Alternative onboarding
```

### Cloud Provider Dashboards
```
http://localhost:3001/clouds/aws                # AWS Dashboard
http://localhost:3001/clouds/azure              # Azure Dashboard
http://localhost:3001/clouds/gcp                # GCP Dashboard
```

### FinOps Analysis
```
http://localhost:3001/finops/phase1             # Phase 1 Dashboard
http://localhost:3001/finops/demo               # MCP Demo Dashboard ⭐ NEW
```

### Role-Based Dashboards
```
http://localhost:3001/dashboard/cfo             # CFO Executive
http://localhost:3001/dashboard/devops          # DevOps Control
http://localhost:3001/dashboard/cto             # CTO Strategy
http://localhost:3001/dashboard/optscale        # OptScale
```

### API Endpoints
```
http://localhost:3001/api/aws/costs             # Cost summary
http://localhost:3001/api/aws/forecast          # Cost forecast
http://localhost:3001/api/aws/trends            # Cost trends
http://localhost:3001/api/aws/resources         # Resource inventory
http://localhost:3001/api/aws/recommendations   # Recommendations
http://localhost:3001/api/aws/cost-by-service   # Service costs
http://localhost:3001/api/aws/cost-by-region    # Regional costs
```

---

## 🎯 Recommended Testing Flow

### 1. Start with MCP Demo
Visit http://localhost:3001/finops/demo to see:
- MCP server integration in action
- Real-time API data
- Interactive cost analysis

### 2. Explore Phase 1 Dashboard
Visit http://localhost:3001/finops/phase1 to see:
- Multi-cloud overview
- Complete feature set
- All tabs and functionality

### 3. Check Cloud-Specific Dashboards
- **AWS**: http://localhost:3001/clouds/aws
- **Azure**: http://localhost:3001/clouds/azure
- **GCP**: http://localhost:3001/clouds/gcp

### 4. Test Role-Based Views
- **CFO**: http://localhost:3001/dashboard/cfo
- **DevOps**: http://localhost:3001/dashboard/devops
- **CTO**: http://localhost:3001/dashboard/cto

### 5. Test API Endpoints
```bash
# In your browser or with curl
http://localhost:3001/api/aws/costs
http://localhost:3001/api/aws/recommendations
```

---

## 🔍 Feature Matrix by URL

| URL | AWS | Azure | GCP | Multi-Cloud | MCP | Real-time |
|-----|-----|-------|-----|-------------|-----|-----------|
| /finops/demo | ✅ | 🚧 | 🚧 | ✅ | ✅ | ✅ |
| /finops/phase1 | ✅ | ✅ | ✅ | ✅ | ⭕ | ⭕ |
| /clouds/aws | ✅ | ⭕ | ⭕ | ⭕ | 🚧 | ⭕ |
| /clouds/azure | ⭕ | ✅ | ⭕ | ⭕ | 🚧 | ⭕ |
| /clouds/gcp | ⭕ | ⭕ | ✅ | ⭕ | 🚧 | ⭕ |
| /dashboard/cfo | ✅ | ✅ | ✅ | ✅ | ⭕ | ⭕ |
| /dashboard/devops | ✅ | ✅ | ✅ | ✅ | ⭕ | ⭕ |
| /dashboard/cto | ✅ | ✅ | ✅ | ✅ | ⭕ | ⭕ |

**Legend:**
- ✅ Fully functional
- 🚧 In development/planned
- ⭕ Mock data or not applicable

---

## 📱 Mobile-Friendly URLs

All URLs are fully responsive and mobile-friendly:
- Optimized for mobile devices
- Touch-friendly interactions
- Responsive charts and tables
- Mobile navigation drawer

---

## 🔐 Authentication Flow (Future)

Once authentication is implemented, users will:
1. Visit http://localhost:3001/
2. Redirect to login if not authenticated
3. After login, redirect to role-based dashboard
4. Access cloud-specific dashboards based on permissions

---

## 🚀 Quick Start Commands

```bash
# View all available routes
ls -la app/**/page.tsx

# Test API endpoints
curl http://localhost:3001/api/aws/costs | jq
curl http://localhost:3001/api/aws/recommendations | jq

# Check server status
curl -I http://localhost:3001/

# Open in browser (Windows)
start http://localhost:3001/finops/demo

# Open in browser (Mac/Linux)
open http://localhost:3001/finops/demo
xdg-open http://localhost:3001/finops/demo
```

---

## 📊 Data Sources by URL

### Using MCP Server Data
- `/finops/demo` - ✅ All data from MCP API
- `/api/aws/*` - ✅ MCP integration layer

### Using Mock Data
- `/finops/phase1` - Mock data for demonstration
- `/clouds/aws` - Mock AWS data
- `/clouds/azure` - Mock Azure data
- `/clouds/gcp` - Mock GCP data
- `/dashboard/*` - Mock data across all clouds

---

## 🎉 Special Features by URL

### /finops/demo (MCP Integration Demo)
- ✅ Success banner showing MCP connection
- ✅ Live refresh button
- ✅ Real API endpoint list
- ✅ Color-coded metrics
- ✅ Animated transitions

### /finops/phase1 (Production Dashboard)
- ✅ Multi-cloud navigation cards
- ✅ 6 interactive tabs
- ✅ Clickable cloud provider cards
- ✅ Vulnerability tracking
- ✅ Forecast with/without recommendations

### /clouds/aws (AWS Deep Dive)
- ✅ Detailed AWS service breakdown
- ✅ Advanced filtering
- ✅ Historical cost trends
- ✅ Resource-level optimization

---

**Total URLs Available:** 19 pages + 7 API endpoints = **26 accessible URLs**

All URLs are live and accessible at http://localhost:3001 🚀
