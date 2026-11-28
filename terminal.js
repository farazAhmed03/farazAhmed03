/**
 * MUHAMMAD FARAZ - LINUX DEVOPS INTERACTIVE TERMINAL
 * Full Virtual File System, Command Execution, Autocomplete, History & DevOps Tool Simulation
 */

(function () {
  'use strict';

  // --- STATE & DATA ---
  let currentDir = '~'; // '~' represents /home/faraz
  let commandHistory = [];
  let historyIndex = -1;

  // Virtual File System Definition
  const vfs = {
    '~': {
      type: 'dir',
      children: {
        'about.txt': {
          type: 'file',
          desc: 'Professional summary and bio',
          getContent: () => getAboutOutput()
        },
        'skills.json': {
          type: 'file',
          desc: 'Technical skills and proficiencies',
          getContent: () => getSkillsOutput()
        },
        'resume.txt': {
          type: 'file',
          desc: 'Curriculum Vitae text overview',
          getContent: () => getResumeOutput()
        },
        'contact.sh': {
          type: 'file',
          isExe: true,
          desc: 'Executable contact links script',
          getContent: () => getContactOutput()
        },
        'experience': {
          type: 'dir',
          desc: 'Work history and professional roles',
          children: {
            'synapse-business.log': {
              type: 'file',
              getContent: () => getSynapseJobOutput()
            },
            'quantum-ronics-mod.log': {
              type: 'file',
              getContent: () => getQuantumJobOutput()
            },
            'infusible-coders.log': {
              type: 'file',
              getContent: () => getInfusibleJobOutput()
            }
          }
        },
        'jobs': { // alias symlink to experience
          type: 'dir',
          alias: 'experience'
        },
        'projects': {
          type: 'dir',
          desc: 'Production & cloud deployment projects',
          children: {
            'prompt-lab-3tier.md': {
              type: 'file',
              getContent: () => getProjectPromptLab()
            },
            'legal-sphere.md': {
              type: 'file',
              getContent: () => getProjectLegalSphere()
            },
            'mehr-community.md': {
              type: 'file',
              getContent: () => getProjectMehr()
            },
            'ucf-flooring.md': {
              type: 'file',
              getContent: () => getProjectUcf()
            },
            'aws-hands-on-labs.md': {
              type: 'file',
              getContent: () => getProjectAwsLabs()
            }
          }
        },
        'certifications': {
          type: 'dir',
          desc: 'Accreditations and training diplomas',
          children: {
            'devops-aws-diploma.txt': {
              type: 'file',
              getContent: () => `📜 DevOps and AWS Diploma\n  Organization: Cyber Wing Institute\n  Date: 10/2026\n  Status: Completed & Verified\n  Focus: AWS, Linux, Docker, K8s, Terraform, CI/CD`
            },
            'aws-cloud-practitioner.txt': {
              type: 'file',
              getContent: () => `📜 AWS Cloud Practitioner Essentials\n  Organization: Amazon Web Services (Coursera)\n  Date: 12/2025\n  Status: Certified`
            },
            'rhel-fundamentals.txt': {
              type: 'file',
              getContent: () => `📜 Red Hat Enterprise Linux Fundamentals\n  Organization: Red Hat (Coursera)\n  Date: 12/2025\n  Status: Certified`
            },
            'aws-solutions-architect.txt': {
              type: 'file',
              getContent: () => `🎯 AWS Certified Solutions Architect - Associate (SAA-C03)\n  Status: Actively Preparing (Mock Exams & Labs)`
            }
          }
        }
      }
    }
  };

  // DOM Elements
  const cliInput = document.getElementById('cli-input');
  const outputArea = document.getElementById('output-area');
  const terminalBody = document.getElementById('terminal-body');
  const currentPwdEls = document.querySelectorAll('.current-pwd');
  const themeSelect = document.getElementById('theme-select');
  const clockEl = document.getElementById('clock');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const btnCopyTerm = document.getElementById('btn-copy-term');
  const terminalWindow = document.querySelector('.terminal-window');

  // --- CLOCK RUNNER ---
  function updateClock() {
    const now = new Date();
    clockEl.textContent = now.toUTCString().split(' ')[4] + ' UTC';
  }
  setInterval(updateClock, 1000);
  updateClock();

  // --- THEME SWITCHER ---
  themeSelect.addEventListener('change', (e) => {
    setTheme(e.target.value);
  });

  function setTheme(themeName) {
    document.body.className = themeName;
    themeSelect.value = themeName;
    localStorage.setItem('faraz_term_theme', themeName);
  }

  const savedTheme = localStorage.getItem('faraz_term_theme');
  if (savedTheme) {
    setTheme(savedTheme);
  }

  // --- FULLSCREEN & COPY HANDLERS ---
  btnFullscreen.addEventListener('click', () => {
    terminalWindow.classList.toggle('fullscreen');
    cliInput.focus();
  });

  btnCopyTerm.addEventListener('click', () => {
    const text = outputArea.innerText;
    navigator.clipboard.writeText(text).then(() => {
      const originalText = btnCopyTerm.textContent;
      btnCopyTerm.textContent = '✅ Copied!';
      setTimeout(() => {
        btnCopyTerm.textContent = originalText;
      }, 1800);
    }).catch(err => {
      console.error('Failed to copy', err);
    });
  });

  // Keep focus in terminal when clicking terminal background
  terminalBody.addEventListener('click', (e) => {
    // If user is selecting text, do not steal focus
    const selection = window.getSelection();
    if (selection.toString().length === 0) {
      cliInput.focus();
    }
  });

  // --- QUICK CHIP BUTTONS ---
  document.querySelectorAll('.cmd-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = btn.getAttribute('data-cmd');
      if (cmd === 'clear') {
        clearTerminal();
      } else {
        executeCommand(cmd);
      }
      cliInput.focus();
    });
  });

  // --- PATH & VFS HELPERS ---
  function getDirObject(pathStr) {
    if (pathStr === '~' || pathStr === '/home/faraz' || pathStr === '') {
      return vfs['~'];
    }
    const cleanPath = pathStr.replace(/^~[\/]?/, '').replace(/^\/home\/faraz[\/]?/, '');
    const parts = cleanPath.split('/').filter(Boolean);

    let cur = vfs['~'];
    for (let part of parts) {
      if (cur.children && cur.children[part]) {
        let child = cur.children[part];
        if (child.alias && vfs['~'].children[child.alias]) {
          child = vfs['~'].children[child.alias];
        }
        cur = child;
      } else {
        return null;
      }
    }
    return cur;
  }

  function updatePrompt() {
    currentPwdEls.forEach(el => {
      el.textContent = currentDir;
    });
  }

  // --- OUTPUT GENERATORS ---

  function getNeofetchOutput() {
    return `
<div class="neofetch-card">
  <div class="neofetch-ascii">
        <span style="color:#e95420;">           _   </span>
        <span style="color:#e95420;">          / \\  </span>
        <span style="color:#e95420;">         /   \\ </span>
        <span style="color:#e95420;">        / /\\  \\</span>
        <span style="color:#e95420;">       / /  \\  \\</span>
        <span style="color:#e95420;">      / / /\\ \\  \\</span>
        <span style="color:#e95420;">     /_/ /  \\ \\_\\</span>
        <span style="color:#e95420;">     \\ \\/ /\\ \\/ /</span>
        <span style="color:#e95420;">      \\  /  \\  / </span>
        <span style="color:#e95420;">       \\/    \\/  </span>
  </div>
  <div class="neofetch-info">
    <div class="neofetch-title">Muhammad Faraz <span style="color:var(--text-dim);">@</span> aws-devops</div>
    <div class="neofetch-subtitle">Junior DevOps Engineer · Cloud & Infrastructure</div>
    <div class="info-item"><span class="info-label">OS:</span><span class="info-val">Ubuntu 24.04.1 LTS x86_64</span></div>
    <div class="info-item"><span class="info-label">Cloud:</span><span class="info-val">Amazon Web Services (AWS)</span></div>
    <div class="info-item"><span class="info-label">Orchestration:</span><span class="info-val">Docker · Kubernetes</span></div>
    <div class="info-item"><span class="info-label">IaC & CI/CD:</span><span class="info-val">Terraform · GitHub Actions · SonarQube · Trivy</span></div>
    <div class="info-item"><span class="info-label">Systems:</span><span class="info-val">Linux (Ubuntu, Rocky) · VMware ESXi · OpenVPN</span></div>
    <div class="info-item"><span class="info-label">Monitoring:</span><span class="info-val">Prometheus · Grafana · CloudWatch</span></div>
    <div class="info-item"><span class="info-label">Uptime:</span><span class="info-val" style="color:var(--color-success);">99.98% (Multi-Tier Resilient)</span></div>
    <div class="info-item"><span class="info-label">Shell:</span><span class="info-val">zsh 5.9 (x86_64-linux-gnu)</span></div>
    <div class="color-palette-bar">
      <span class="color-block" style="background:#e95420;"></span>
      <span class="color-block" style="background:#77216f;"></span>
      <span class="color-block" style="background:#4ade80;"></span>
      <span class="color-block" style="background:#60a5fa;"></span>
      <span class="color-block" style="background:#facc15;"></span>
      <span class="color-block" style="background:#cbd5e1;"></span>
    </div>
  </div>
</div>
<div style="margin: 8px 0; color: var(--text-dim); font-size: 12.5px;">
  💡 <span style="color: var(--text-bright);">Tip:</span> Click quick action buttons above or type <span class="cmd-clickable" onclick="window.runTermCmd('help')">help</span>, <span class="cmd-clickable" onclick="window.runTermCmd('whoami')">whoami</span>, <span class="cmd-clickable" onclick="window.runTermCmd('skills')">skills</span>, <span class="cmd-clickable" onclick="window.runTermCmd('jobs')">jobs</span>, or <span class="cmd-clickable" onclick="window.runTermCmd('cd projects')">cd projects</span>!
</div>`;
  }

  function getHelpOutput() {
    return `
<div class="section-card">
  <div class="card-header">
    <span class="card-title">📖 Available Terminal Commands</span>
    <span class="card-badge">DevOps Shell v2.4</span>
  </div>
  <table class="cli-table">
    <thead>
      <tr>
        <th style="width: 140px;">Command</th>
        <th>Description</th>
        <th>Example</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('whoami')">whoami</span></td>
        <td>Display professional summary and profile overview</td>
        <td><code>whoami</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('skills')">skills</span></td>
        <td>Show technical skill matrix (AWS, K8s, Docker, IaC, Linux)</td>
        <td><code>skills</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('jobs')">jobs / experience</span></td>
        <td>View detailed professional work experience</td>
        <td><code>jobs</code> or <code>cd jobs && ls</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('projects')">projects</span></td>
        <td>List cloud infrastructure & software projects with live links</td>
        <td><code>projects</code> or <code>cd projects</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('certs')">certs</span></td>
        <td>View verified certifications & credentials</td>
        <td><code>certs</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('ls')">ls [path]</span></td>
        <td>List directory contents in virtual filesystem</td>
        <td><code>ls</code>, <code>ls jobs</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('cd jobs')">cd &lt;dir&gt;</span></td>
        <td>Change directory (e.g., <code>jobs</code>, <code>projects</code>, <code>certs</code>, <code>..</code>)</td>
        <td><code>cd jobs</code>, <code>cd ..</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('cat about.txt')">cat &lt;file&gt;</span></td>
        <td>Read file contents directly to stdout</td>
        <td><code>cat about.txt</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('pwd')">pwd</span></td>
        <td>Print current working directory path</td>
        <td><code>pwd</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('docker ps')">docker ps</span></td>
        <td>List running Docker containers simulation</td>
        <td><code>docker ps</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('kubectl get pods')">kubectl get pods</span></td>
        <td>Check Kubernetes production pods status</td>
        <td><code>kubectl get pods</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('terraform plan')">terraform plan</span></td>
        <td>Simulate Terraform AWS infrastructure execution plan</td>
        <td><code>terraform plan</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('contact')">contact</span></td>
        <td>Display email, phone, LinkedIn, GitHub and WhatsApp</td>
        <td><code>contact</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('curl resume')">curl resume</span></td>
        <td>Fetch resume download links & quick summary</td>
        <td><code>curl resume</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('theme dracula')">theme &lt;name&gt;</span></td>
        <td>Switch theme: ubuntu, matrix, cyberpunk, dracula, minimal</td>
        <td><code>theme matrix</code></td>
      </tr>
      <tr>
        <td><span class="cmd-clickable" onclick="window.runTermCmd('clear')">clear</span></td>
        <td>Clear current terminal screen</td>
        <td><code>clear</code></td>
      </tr>
    </tbody>
  </table>
</div>`;
  }

  function getAboutOutput() {
    return `
<div class="section-card">
  <div class="card-header">
    <span class="card-title">👤 Muhammad Faraz &mdash; Junior DevOps Engineer</span>
    <span class="card-badge">Islamabad / Remote</span>
  </div>
  <p style="margin-bottom: 12px; font-size: 13.5px; line-height: 1.7;">
    Junior DevOps Engineer with hands-on AWS experience across <strong>EC2, VPC, ALB, Auto Scaling, ECS Fargate, ECR, S3, CloudFront</strong> and <strong>Route 53</strong>, plus <strong>Terraform, Docker, Kubernetes</strong> and <strong>GitHub Actions CI/CD</strong>.
  </p>
  <p style="margin-bottom: 12px; font-size: 13.5px; line-height: 1.7;">
    Successfully migrated a <strong>600GB+ VMware VM to AWS</strong> using AWS MGN in a pilot environment, managed multi-host VMware ESXi virtualized environments with NVIDIA A100 GPU passthrough, and architected multi-tier resilient cloud deployments with automated rollbacks.
  </p>
  <div style="background: rgba(255,255,255,0.02); border-left: 3px solid var(--accent-primary); padding: 8px 12px; margin: 10px 0;">
    <strong>🎯 Objective:</strong> Seeking a Junior DevOps Engineer role to engineer resilient infrastructure, automate CI/CD pipelines, and scale cloud operations.
  </div>
  <div class="tech-tags">
    <span class="tech-tag">AWS Cloud</span>
    <span class="tech-tag">Docker</span>
    <span class="tech-tag">Kubernetes</span>
    <span class="tech-tag">Terraform IaC</span>
    <span class="tech-tag">GitHub Actions</span>
    <span class="tech-tag">Prometheus & Grafana</span>
    <span class="tech-tag">Linux (Ubuntu, Rocky)</span>
    <span class="tech-tag">VMware ESXi</span>
  </div>
</div>`;
  }

  function getSkillsOutput() {
    return `
<div class="section-card">
  <div class="card-header">
    <span class="card-title">⚡ Technical Skills Matrix</span>
    <span class="card-badge">DevOps & Cloud Native</span>
  </div>
  
  <div style="margin-bottom: 14px;">
    <div style="color: var(--color-dir); font-weight: 700; margin-bottom: 4px;">☁️ AWS (Amazon Web Services):</div>
    <div class="tech-tags">
      <span class="tech-tag">EC2</span>
      <span class="tech-tag">VPC & Subnets</span>
      <span class="tech-tag">ALB & Target Groups</span>
      <span class="tech-tag">Auto Scaling</span>
      <span class="tech-tag">ECS Fargate</span>
      <span class="tech-tag">ECR</span>
      <span class="tech-tag">S3</span>
      <span class="tech-tag">CloudFront</span>
      <span class="tech-tag">Route 53</span>
      <span class="tech-tag">RDS</span>
      <span class="tech-tag">IAM & Least Privilege</span>
      <span class="tech-tag">AWS MGN (Migration)</span>
      <span class="tech-tag">Transit Gateway</span>
      <span class="tech-tag">NAT Gateway</span>
      <span class="tech-tag">CloudWatch</span>
    </div>
  </div>

  <div style="margin-bottom: 14px;">
    <div style="color: var(--color-exe); font-weight: 700; margin-bottom: 4px;">🐳 Containers & Orchestration:</div>
    <div class="tech-tags">
      <span class="tech-tag">Docker</span>
      <span class="tech-tag">Multi-Stage Builds</span>
      <span class="tech-tag">Docker Compose</span>
      <span class="tech-tag">Kubernetes (Deployments, Services, Namespaces, Replicas)</span>
    </div>
  </div>

  <div style="margin-bottom: 14px;">
    <div style="color: var(--color-highlight); font-weight: 700; margin-bottom: 4px;">🏗️ IaC & CI/CD Pipelines:</div>
    <div class="tech-tags">
      <span class="tech-tag">Terraform (Modules, S3 State Locking, Hosted Zones)</span>
      <span class="tech-tag">GitHub Actions CI/CD</span>
      <span class="tech-tag">SonarQube (Code Quality & Security)</span>
      <span class="tech-tag">Trivy (Vulnerability Scanning)</span>
      <span class="tech-tag">Git Version Control</span>
    </div>
  </div>

  <div>
    <div style="color: var(--accent-secondary); font-weight: 700; margin-bottom: 4px;">🐧 Systems, Virtualization & Observability:</div>
    <div class="tech-tags">
      <span class="tech-tag">Linux (Ubuntu, Rocky)</span>
      <span class="tech-tag">VMware ESXi</span>
      <span class="tech-tag">vCenter Converter</span>
      <span class="tech-tag">Prometheus</span>
      <span class="tech-tag">Grafana</span>
      <span class="tech-tag">Security Groups & Firewall</span>
      <span class="tech-tag">DNS</span>
      <span class="tech-tag">OpenVPN</span>
      <span class="tech-tag">NVIDIA A100 GPU Passthrough / CUDA</span>
    </div>
  </div>
</div>`;
  }

  function getSynapseJobOutput() {
    return `
<div class="job-item">
  <div class="job-header">
    <span class="job-role">DevOps Engineer Intern</span> &mdash; 
    <span class="job-company">Synapse Business Private Limited</span>
    <div class="job-period">📅 09/2026 &mdash; 11/2026</div>
  </div>
  <ul class="bullet-list">
    <li>Built CI/CD pipelines with GitHub Actions to lint, build and deploy containerized web apps to AWS EC2 via SSH, with manual rollback.</li>
    <li>Created multi-stage Dockerfiles with non-root users and docker-compose configurations for consistent deployments.</li>
    <li>Integrated SonarQube into CI workflows to detect bugs, code smells and secret leaks before deployment.</li>
    <li>Provisioned AWS infrastructure with Terraform using native S3 state locking, and imported existing Route 53 hosted zones into state.</li>
    <li>Configured ALB and Auto Scaling Groups for high availability, with SSL managed via ACM and Certbot.</li>
    <li>Configured Prometheus and Grafana to monitor host resource utilization.</li>
    <li>Used Git and GitHub for version control, with branches and pull requests.</li>
  </ul>
</div>`;
  }

  function getQuantumJobOutput() {
    return `
<div class="job-item">
  <div class="job-header">
    <span class="job-role">Junior Infrastructure Engineer</span> &mdash; 
    <span class="job-company">Quantum Ronics (Ministry of Defence Project)</span>
    <div class="job-period">📅 03/2026 &mdash; 09/2026</div>
  </div>
  <ul class="bullet-list">
    <li>Migrated a 600GB+ VMware VM to AWS using MGN, covering replication and cutover in a pilot environment.</li>
    <li>Administered 4 ESXi hosts and 20+ virtual machines, with backup administration for additional hosts.</li>
    <li>Configured NVIDIA A100 GPU passthrough with CUDA on ESXi to support AI workloads.</li>
    <li>Implemented least-privilege, role-based access in ESXi, restricting users to VM power operations.</li>
    <li>Configured company-wide OpenVPN remote access for secure connectivity.</li>
    <li>Migrated 12-13 VMs (8TB+) between separate office networks using vCenter Converter.</li>
    <li>Set up Prometheus and Grafana monitoring on live ESXi servers (12-13 users), flagging resource overload to the team.</li>
  </ul>
</div>`;
  }

  function getInfusibleJobOutput() {
    return `
<div class="job-item">
  <div class="job-header">
    <span class="job-role">Web Developer Intern</span> &mdash; 
    <span class="job-company">Infusible Coders Pvt Ltd</span>
    <div class="job-period">📅 12/2023 &mdash; 03/2024</div>
  </div>
  <ul class="bullet-list">
    <li>Built MongoDB, Express.js and Node.js backend systems; handled 30-40% of API integration on React and JavaScript frontend.</li>
    <li>Developed and integrated third-party and internal APIs, including a Weather API and a complete blog system.</li>
    <li>Implemented secure authentication and authorization (JWT, role-based access control, input sanitization).</li>
    <li>Fixed database connectivity issues; set up consistent local environments with MongoDB inside Docker containers.</li>
    <li>Used Git for collaborative development, joined code reviews and worked with a cross-functional team to ship features.</li>
  </ul>
</div>`;
  }

  function getJobsOutput() {
    return `
<div class="section-card">
  <div class="card-header">
    <span class="card-title">💼 Professional Experience</span>
    <span class="card-badge">3 Roles · Production Track Record</span>
  </div>
  ${getSynapseJobOutput()}
  ${getQuantumJobOutput()}
  ${getInfusibleJobOutput()}
</div>`;
  }

  function getProjectPromptLab() {
    return `
<div class="project-card">
  <div class="proj-header">
    <span class="proj-name">The Prompt Lab: 3-Tier AWS Deployment</span> &nbsp;
    <span class="proj-badge">(DevOps Diploma Lab)</span> &nbsp;
    <a href="https://farazahmed03.github.io" target="_blank" rel="noopener noreferrer" class="term-link">[🔗 Live Project]</a>
  </div>
  <ul class="bullet-list">
    <li>Engineered a high-availability 3-tier AWS deployment with Docker containerization and Terraform IaC.</li>
    <li>Automated build and zero-downtime deployment workflows using GitHub Actions CI/CD.</li>
    <li>Configured Public Application Load Balancer (ALB) with Auto Scaling Groups, Route 53 alias record, and ACM SSL encryption.</li>
    <li>Integrated Prometheus monitoring and health checks for continuous uptime.</li>
  </ul>
  <div class="tech-tags">
    <span class="tech-tag">AWS ALB</span>
    <span class="tech-tag">Docker</span>
    <span class="tech-tag">Terraform</span>
    <span class="tech-tag">GitHub Actions</span>
    <span class="tech-tag">Route 53</span>
    <span class="tech-tag">ACM SSL</span>
    <span class="tech-tag">Prometheus</span>
  </div>
</div>`;
  }

  function getProjectLegalSphere() {
    return `
<div class="project-card">
  <div class="proj-header">
    <span class="proj-name">Legal Sphere: Lawyer Management System</span> &nbsp;
    <span class="proj-badge">(Final Year Project)</span> &nbsp;
    <a href="https://github.com/farazAhmed03" target="_blank" rel="noopener noreferrer" class="term-link">[🔗 GitHub Repo]</a>
  </div>
  <ul class="bullet-list">
    <li>Containerized full-stack MERN application microservices deployed on AWS ECS Fargate with Amazon ECR image registry.</li>
    <li>Provisioned custom VPC architecture with public and private subnets, Application Load Balancer (ALB), and Auto Scaling.</li>
    <li>Automated CI/CD with GitHub Actions CI workflows for linting, testing, and container deployment.</li>
  </ul>
  <div class="tech-tags">
    <span class="tech-tag">AWS ECS Fargate</span>
    <span class="tech-tag">Amazon ECR</span>
    <span class="tech-tag">VPC</span>
    <span class="tech-tag">ALB</span>
    <span class="tech-tag">Auto Scaling</span>
    <span class="tech-tag">Docker</span>
    <span class="tech-tag">MERN</span>
  </div>
</div>`;
  }

  function getProjectMehr() {
    return `
<div class="project-card">
  <div class="proj-header">
    <span class="proj-name">Mehr Community Society: AWS Deployment</span> &nbsp;
    <span class="proj-badge">(Client Project)</span> &nbsp;
    <a href="https://farazahmed03.github.io" target="_blank" rel="noopener noreferrer" class="term-link">[🔗 Live Project]</a>
  </div>
  <ul class="bullet-list">
    <li>Architected decoupled cloud frontend utilizing Amazon S3 static hosting accelerated by CloudFront CDN distribution.</li>
    <li>Deployed EC2 backend instances behind an Application Load Balancer (ALB) with health checks.</li>
    <li>Configured custom domain routing via Route 53 with ACM SSL certificate and automatic HTTP-to-HTTPS redirection.</li>
  </ul>
  <div class="tech-tags">
    <span class="tech-tag">AWS S3</span>
    <span class="tech-tag">CloudFront CDN</span>
    <span class="tech-tag">EC2</span>
    <span class="tech-tag">ALB</span>
    <span class="tech-tag">Route 53</span>
    <span class="tech-tag">ACM SSL</span>
  </div>
</div>`;
  }

  function getProjectUcf() {
    return `
<div class="project-card">
  <div class="proj-header">
    <span class="proj-name">UCF - United Concrete Flooring Website</span> &nbsp;
    <span class="proj-badge">(Client Project)</span> &nbsp;
    <a href="https://farazahmed03.github.io" target="_blank" rel="noopener noreferrer" class="term-link">[🔗 Live Project]</a>
  </div>
  <ul class="bullet-list">
    <li>Engineered and containerized MERN application with Docker for seamless environment parity.</li>
    <li>Deployed and hosted on cloud infrastructure with automated database persistence and ongoing maintenance.</li>
  </ul>
  <div class="tech-tags">
    <span class="tech-tag">Docker</span>
    <span class="tech-tag">MERN</span>
    <span class="tech-tag">Hostinger VPS</span>
    <span class="tech-tag">Nginx</span>
  </div>
</div>`;
  }

  function getProjectAwsLabs() {
    return `
<div class="project-card">
  <div class="proj-header">
    <span class="proj-name">AWS Hands-On Infrastructure Labs</span> &nbsp;
    <span class="proj-badge">(10+ Advanced Labs)</span> &nbsp;
    <a href="https://github.com/farazAhmed03" target="_blank" rel="noopener noreferrer" class="term-link">[🔗 Labs Code]</a>
  </div>
  <ul class="bullet-list">
    <li>Architected ECS Fargate 3-tier application in custom VPC, ALB, Auto Scaling, RDS, and ECR.</li>
    <li>Implemented Transit Gateway interconnected across 4 VPCs with isolated routing tables and security groups.</li>
    <li>Configured multi-region S3 replication, CloudWatch alarms, and automated IAM policies.</li>
  </ul>
  <div class="tech-tags">
    <span class="tech-tag">Transit Gateway</span>
    <span class="tech-tag">Multi-VPC</span>
    <span class="tech-tag">ECS Fargate</span>
    <span class="tech-tag">RDS</span>
    <span class="tech-tag">CloudWatch</span>
  </div>
</div>`;
  }

  function getProjectsOutput() {
    return `
<div class="section-card">
  <div class="card-header">
    <span class="card-title">🚀 Featured Projects & Cloud Deployments</span>
    <span class="card-badge">Production & Lab Deployments</span>
  </div>
  ${getProjectPromptLab()}
  ${getProjectLegalSphere()}
  ${getProjectMehr()}
  ${getProjectUcf()}
  ${getProjectAwsLabs()}
</div>`;
  }

  function getCertsOutput() {
    return `
<div class="section-card">
  <div class="card-header">
    <span class="card-title">📜 Certifications & Training</span>
    <span class="card-badge">Verified Credentials</span>
  </div>
  <ul class="bullet-list" style="font-size: 13.5px;">
    <li style="margin-bottom: 10px;">
      <strong>DevOps and AWS Diploma</strong> &mdash; Cyber Wing Institute (10/2026)<br/>
      <span style="color:var(--text-dim);">Comprehensive hands-on training across AWS, Docker, Kubernetes, Terraform, Prometheus, and CI/CD.</span><br/>
      <a href="https://farazahmed03.github.io" target="_blank" rel="noopener noreferrer" class="term-link">[Verify Certificate]</a>
    </li>
    <li style="margin-bottom: 10px;">
      <strong>AWS Cloud Practitioner Essentials</strong> &mdash; Amazon Web Services / Coursera (12/2025)<br/>
      <span style="color:var(--text-dim);">AWS core cloud concepts, security, architecture, pricing, and support models.</span><br/>
      <a href="https://farazahmed03.github.io" target="_blank" rel="noopener noreferrer" class="term-link">[Verify Certificate]</a>
    </li>
    <li style="margin-bottom: 10px;">
      <strong>Red Hat Enterprise Linux Fundamentals</strong> &mdash; Red Hat / Coursera (12/2025)<br/>
      <span style="color:var(--text-dim);">Enterprise Linux system administration, storage, file permissions, systemd, and networking.</span><br/>
      <a href="https://farazahmed03.github.io" target="_blank" rel="noopener noreferrer" class="term-link">[Verify Certificate]</a>
    </li>
    <li style="margin-bottom: 10px;">
      <strong>AWS Solutions Architect Associate (SAA-C03)</strong> &mdash; Actively Preparing<br/>
      <span style="color:var(--text-dim);">Deep dive into high-availability architectures, multi-tier decoupling, and disaster recovery.</span>
    </li>
  </ul>

  <div style="margin-top: 16px; border-top: 1px dashed var(--border-subtle); padding-top: 10px;">
    <span style="color:var(--color-dir); font-weight:700;">🎓 Education:</span><br/>
    <strong>BS in Computer Science</strong> &mdash; Kohat University of Science and Technology (2021 &mdash; 2025)
  </div>
</div>`;
  }

  function getContactOutput() {
    return `
<div class="section-card">
  <div class="card-header">
    <span class="card-title">✉️ Connect with Muhammad Faraz</span>
    <span class="card-badge">Status: Available for Roles</span>
  </div>
  <table class="cli-table">
    <tbody>
      <tr>
        <td style="width: 140px; color: var(--accent-primary); font-weight: 600;">📧 Email</td>
        <td><a href="mailto:faraz.csdev@gmail.com" class="term-link">faraz.csdev@gmail.com</a></td>
      </tr>
      <tr>
        <td style="color: var(--accent-primary); font-weight: 600;">📱 Phone / WhatsApp</td>
        <td><a href="https://wa.me/923449260254" target="_blank" rel="noopener noreferrer" class="term-link">+92 344 9260254</a></td>
      </tr>
      <tr>
        <td style="color: var(--accent-primary); font-weight: 600;">💼 LinkedIn</td>
        <td><a href="https://linkedin.com/in/muhammad-faraz-03042002f" target="_blank" rel="noopener noreferrer" class="term-link">linkedin.com/in/muhammad-faraz-03042002f</a></td>
      </tr>
      <tr>
        <td style="color: var(--accent-primary); font-weight: 600;">🐙 GitHub</td>
        <td><a href="https://github.com/farazAhmed03" target="_blank" rel="noopener noreferrer" class="term-link">github.com/farazAhmed03</a></td>
      </tr>
      <tr>
        <td style="color: var(--accent-primary); font-weight: 600;">🌐 Portfolio</td>
        <td><a href="https://farazahmed03.github.io" target="_blank" rel="noopener noreferrer" class="term-link">farazahmed03.github.io</a></td>
      </tr>
    </tbody>
  </table>
</div>`;
  }

  function getResumeOutput() {
    return `
<div class="section-card">
  <div class="card-header">
    <span class="card-title">📄 Muhammad Faraz - Resume Overview</span>
    <span class="card-badge">Junior DevOps Engineer</span>
  </div>
  <p style="margin-bottom: 8px;">
    Click below to view or contact directly for the full PDF copy:
  </p>
  <div style="display: flex; gap: 12px; margin: 12px 0; flex-wrap: wrap;">
    <a href="mailto:faraz.csdev@gmail.com?subject=Resume%20Request%20-%20Muhammad%20Faraz" class="cmd-chip" style="text-decoration:none;">📥 Request Official PDF via Email</a>
    <a href="https://linkedin.com/in/muhammad-faraz-03042002f" target="_blank" rel="noopener noreferrer" class="cmd-chip" style="text-decoration:none;">💼 Connect on LinkedIn</a>
    <a href="https://github.com/farazAhmed03" target="_blank" rel="noopener noreferrer" class="cmd-chip" style="text-decoration:none;">🐙 View GitHub Repos</a>
  </div>
  <div style="font-size: 12px; color: var(--text-dim); margin-top: 8px;">
    Tip: Type <span class="cmd-clickable" onclick="window.runTermCmd('whoami')">whoami</span> or <span class="cmd-clickable" onclick="window.runTermCmd('jobs')">jobs</span> to view the full verified experience inline.
  </div>
</div>`;
  }

  function getDockerPsOutput() {
    return `
<div class="cli-table-wrapper">
  <table class="cli-table">
    <thead>
      <tr>
        <th>CONTAINER ID</th>
        <th>IMAGE</th>
        <th>COMMAND</th>
        <th>CREATED</th>
        <th>STATUS</th>
        <th>PORTS</th>
        <th>NAMES</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>d7a31b409e12</code></td>
        <td><code>faraz/prompt-lab:v2.4</code></td>
        <td><code>"docker-entrypoint.s…"</code></td>
        <td>2 hours ago</td>
        <td><span class="badge-status status-running">Up 2 hours</span></td>
        <td><code>0.0.0.0:80->80/tcp</code></td>
        <td style="color:var(--color-dir);">prompt-lab-web</td>
      </tr>
      <tr>
        <td><code>89b5fc729c11</code></td>
        <td><code>prom/prometheus:v2.50</code></td>
        <td><code>"/bin/prometheus --c…"</code></td>
        <td>5 hours ago</td>
        <td><span class="badge-status status-running">Up 5 hours</span></td>
        <td><code>0.0.0.0:9090->9090/tcp</code></td>
        <td style="color:var(--color-dir);">prometheus-metrics</td>
      </tr>
      <tr>
        <td><code>4e81fa049b28</code></td>
        <td><code>grafana/grafana:latest</code></td>
        <td><code>"/run.sh"</code></td>
        <td>5 hours ago</td>
        <td><span class="badge-status status-running">Up 5 hours</span></td>
        <td><code>0.0.0.0:3000->3000/tcp</code></td>
        <td style="color:var(--color-dir);">grafana-dashboards</td>
      </tr>
      <tr>
        <td><code>31f29ac710bd</code></td>
        <td><code>sonarqube:community</code></td>
        <td><code>"bin/sonar.sh"</code></td>
        <td>1 day ago</td>
        <td><span class="badge-status status-running">Up 24 hours</span></td>
        <td><code>0.0.0.0:9000->9000/tcp</code></td>
        <td style="color:var(--color-dir);">sonarqube-ci</td>
      </tr>
    </tbody>
  </table>
</div>`;
  }

  function getKubectlOutput() {
    return `
<div class="cli-table-wrapper">
  <table class="cli-table">
    <thead>
      <tr>
        <th>NAME</th>
        <th>READY</th>
        <th>STATUS</th>
        <th>RESTARTS</th>
        <th>AGE</th>
        <th>IP</th>
        <th>NODE</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="color:var(--color-dir);">legal-sphere-frontend-78d4c9-xj812</td>
        <td>1/1</td>
        <td><span class="badge-status status-running">Running</span></td>
        <td>0</td>
        <td>14d</td>
        <td><code>10.0.2.45</code></td>
        <td>ip-10-0-1-12.ec2.internal</td>
      </tr>
      <tr>
        <td style="color:var(--color-dir);">legal-sphere-backend-56f87b-2pl90</td>
        <td>1/1</td>
        <td><span class="badge-status status-running">Running</span></td>
        <td>0</td>
        <td>14d</td>
        <td><code>10.0.2.89</code></td>
        <td>ip-10-0-1-12.ec2.internal</td>
      </tr>
      <tr>
        <td style="color:var(--color-dir);">prometheus-server-85bd76-mql34</td>
        <td>1/1</td>
        <td><span class="badge-status status-running">Running</span></td>
        <td>0</td>
        <td>28d</td>
        <td><code>10.0.3.110</code></td>
        <td>ip-10-0-1-18.ec2.internal</td>
      </tr>
    </tbody>
  </table>
</div>`;
  }

  function getTerraformPlanOutput() {
    return `
<div style="font-family: var(--font-mono); font-size: 12.5px; background: rgba(0,0,0,0.3); padding: 12px; border-radius: var(--radius-sm); border-left: 3px solid var(--color-success);">
<span style="color:var(--color-prompt-path);">Terraform used the selected providers to generate the following execution plan. Resource actions are indicated with the following symbols:</span>
  <span style="color:var(--color-success);">+ create</span>

Terraform will perform the following actions:

  <span style="color:var(--color-success);"># aws_lb.main_alb will be created</span>
  <span style="color:var(--color-success);">+ resource "aws_lb" "main_alb" {</span>
      <span style="color:var(--color-success);">+ arn_suffix                 = (known after apply)</span>
      <span style="color:var(--color-success);">+ dns_name                   = (known after apply)</span>
      <span style="color:var(--color-success);">+ enable_deletion_protection = false</span>
      <span style="color:var(--color-success);">+ internal                   = false</span>
      <span style="color:var(--color-success);">+ load_balancer_type         = "application"</span>
      <span style="color:var(--color-success);">+ name                       = "faraz-devops-alb"</span>
      <span style="color:var(--color-success);">+ security_groups            = [ (known after apply) ]</span>
      <span style="color:var(--color-success);">+ subnets                    = [ (known after apply) ]</span>
    <span style="color:var(--color-success);">}</span>

<span style="color:var(--color-success); font-weight:700;">Plan: 1 to add, 0 to change, 0 to destroy.</span>
<span style="color:var(--text-dim);">Changes to Outputs:</span>
  <span style="color:var(--color-success);">+ alb_dns_name = (known after apply)</span>
</div>`;
  }

  function getLsOutput(targetPath) {
    const dirObj = getDirObject(targetPath || currentDir);
    if (!dirObj || dirObj.type !== 'dir') {
      return `<span style="color:var(--color-error);">ls: cannot access '${targetPath}': No such file or directory</span>`;
    }

    const entries = [];
    const children = dirObj.children || {};
    
    for (let name in children) {
      const item = children[name];
      if (item.type === 'dir') {
        entries.push(`
          <div class="ls-item ls-dir" onclick="window.runTermCmd('cd ${name}')" title="Folder - Click to cd">
            📁 ${name}/
          </div>
        `);
      } else if (item.isExe) {
        entries.push(`
          <div class="ls-item ls-exe" onclick="window.runTermCmd('cat ${name}')" title="Executable Script - Click to run">
            ⚙️ ${name}*
          </div>
        `);
      } else {
        entries.push(`
          <div class="ls-item ls-file" onclick="window.runTermCmd('cat ${name}')" title="File - Click to read">
            📄 ${name}
          </div>
        `);
      }
    }

    return `<div class="ls-grid">${entries.join('')}</div>`;
  }

  function handleCd(target) {
    if (!target || target === '~' || target === '/home/faraz') {
      currentDir = '~';
      updatePrompt();
      return '';
    }

    if (target === '..') {
      if (currentDir !== '~') {
        const parts = currentDir.split('/');
        parts.pop();
        currentDir = parts.join('/') || '~';
        updatePrompt();
      }
      return '';
    }

    if (target === '/' || target === '/root') {
      return `<span style="color:var(--color-error);">bash: cd: ${target}: Permission denied (staying in /home/faraz)</span>`;
    }

    // Resolving target path
    let newPath = currentDir === '~' ? `~/${target}` : `${currentDir}/${target}`;
    newPath = newPath.replace(/\/+/g, '/').replace(/\/$/, '');

    const dirObj = getDirObject(newPath);
    if (dirObj && dirObj.type === 'dir') {
      currentDir = newPath;
      updatePrompt();
      return '';
    }

    return `<span style="color:var(--color-error);">bash: cd: ${target}: No such file or directory</span>`;
  }

  function handleCat(filename) {
    if (!filename) {
      return `<span style="color:var(--color-error);">cat: missing file operand</span>`;
    }

    const cur = getDirObject(currentDir);
    if (cur && cur.children && cur.children[filename]) {
      const file = cur.children[filename];
      if (file.type === 'dir') {
        return `<span style="color:var(--color-error);">cat: ${filename}: Is a directory</span>`;
      }
      if (typeof file.getContent === 'function') {
        return file.getContent();
      }
      return file.content || '';
    }

    return `<span style="color:var(--color-error);">cat: ${filename}: No such file or directory</span>`;
  }

  // --- COMMAND EXECUTOR ---
  function executeCommand(rawCmd) {
    const trimmed = rawCmd.trim();
    if (!trimmed) return;

    // Save to history
    if (commandHistory[commandHistory.length - 1] !== trimmed) {
      commandHistory.push(trimmed);
    }
    historyIndex = commandHistory.length;

    // Render command line in output
    const cmdRow = document.createElement('div');
    cmdRow.className = 'term-row';

    const historyLine = document.createElement('div');
    historyLine.className = 'history-cmd-line';
    historyLine.innerHTML = `
      <span class="prompt-user">faraz@aws-devops</span><span class="prompt-colon">:</span><span class="prompt-path">${currentDir}</span><span class="prompt-symbol">$</span>
      <span>${escapeHtml(trimmed)}</span>
    `;
    cmdRow.appendChild(historyLine);

    // Process command
    const parts = trimmed.split(/\s+/);
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    const outputBlock = document.createElement('div');
    outputBlock.className = 'output-block';

    let resultHtml = '';

    switch (command) {
      case 'help':
        resultHtml = getHelpOutput();
        break;

      case 'whoami':
      case 'about':
        resultHtml = getAboutOutput();
        break;

      case 'skills':
        resultHtml = getSkillsOutput();
        break;

      case 'jobs':
      case 'experience':
      case 'work':
        resultHtml = getJobsOutput();
        break;

      case 'projects':
      case 'project':
        resultHtml = getProjectsOutput();
        break;

      case 'certs':
      case 'certifications':
      case 'cert':
        resultHtml = getCertsOutput();
        break;

      case 'contact':
        resultHtml = getContactOutput();
        break;

      case 'resume':
      case 'cv':
        resultHtml = getResumeOutput();
        break;

      case 'curl':
        if (args.length > 0 && args[0].toLowerCase().includes('resume')) {
          resultHtml = getResumeOutput();
        } else {
          resultHtml = `<code>HTTP/2 200 OK\ncontent-type: text/plain; charset=utf-8\n\nMuhammad Faraz - Junior DevOps Engineer\nEmail: faraz.csdev@gmail.com\nGitHub: github.com/farazAhmed03</code>`;
        }
        break;

      case 'neofetch':
      case 'fastfetch':
        resultHtml = getNeofetchOutput();
        break;

      case 'docker':
        if (args[0] === 'ps' || args[0] === 'container') {
          resultHtml = getDockerPsOutput();
        } else {
          resultHtml = `Usage: <code>docker ps</code> to inspect running containers.`;
        }
        break;

      case 'kubectl':
        if (args[0] === 'get' && (args[1] === 'pods' || args[1] === 'pod')) {
          resultHtml = getKubectlOutput();
        } else {
          resultHtml = `Usage: <code>kubectl get pods</code> to inspect cluster pods.`;
        }
        break;

      case 'terraform':
        if (args[0] === 'plan' || args[0] === 'apply') {
          resultHtml = getTerraformPlanOutput();
        } else {
          resultHtml = `Usage: <code>terraform plan</code> to preview infrastructure diff.`;
        }
        break;

      case 'ls':
      case 'dir':
        resultHtml = getLsOutput(args[0]);
        break;

      case 'cd':
        resultHtml = handleCd(args[0]);
        break;

      case 'pwd':
        resultHtml = `<code>/home/faraz${currentDir === '~' ? '' : currentDir.replace('~', '')}</code>`;
        break;

      case 'cat':
        resultHtml = handleCat(args[0]);
        break;

      case 'clear':
      case 'cls':
        clearTerminal();
        return;

      case 'theme':
        if (args[0]) {
          const t = 'theme-' + args[0].toLowerCase().replace('theme-', '');
          const valid = ['theme-ubuntu', 'theme-matrix', 'theme-cyberpunk', 'theme-dracula', 'theme-minimal'];
          if (valid.includes(t)) {
            setTheme(t);
            resultHtml = `<span style="color:var(--color-success);">Theme switched to ${args[0]}</span>`;
          } else {
            resultHtml = `<span style="color:var(--color-error);">Unknown theme '${args[0]}'. Available: ubuntu, matrix, cyberpunk, dracula, minimal</span>`;
          }
        } else {
          resultHtml = `Available themes: ubuntu, matrix, cyberpunk, dracula, minimal. Example: <code>theme matrix</code>`;
        }
        break;

      case 'date':
        resultHtml = `<code>${new Date().toString()}</code>`;
        break;

      case 'uptime':
        resultHtml = `<code>21:05:00 up 45 days, 14:32, 1 user, load average: 0.12, 0.08, 0.05</code>`;
        break;

      case 'history':
        resultHtml = commandHistory.map((c, i) => `<div>${i + 1}&nbsp;&nbsp;${escapeHtml(c)}</div>`).join('');
        break;

      case 'sudo':
        resultHtml = `<span style="color:var(--color-error);">⚠️ User 'faraz' is not in the sudoers file. This incident will be reported to Santa Claus 🎅</span>`;
        break;

      case 'rm':
        resultHtml = `<span style="color:var(--color-error);">Nice try! Production protection is enabled: rm is disabled. 🛡️</span>`;
        break;

      case 'exit':
        resultHtml = `<span>Goodbye! Terminal will restart... (refresh page if you truly want to reboot) 😉</span>`;
        break;

      case 'uname':
        resultHtml = `<code>Linux aws-devops-box 6.8.0-aws #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux</code>`;
        break;

      default:
        resultHtml = `<span style="color:var(--color-error);">bash: ${escapeHtml(command)}: command not found.</span> Type <span class="cmd-clickable" onclick="window.runTermCmd('help')">help</span> to list available commands.`;
        break;
    }

    if (resultHtml) {
      outputBlock.innerHTML = resultHtml;
      cmdRow.appendChild(outputBlock);
    }

    outputArea.appendChild(cmdRow);
    terminalBody.scrollTop = terminalBody.scrollHeight;
  }

  function clearTerminal() {
    outputArea.innerHTML = '';
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // Global helper for clickable inline commands
  window.runTermCmd = function (cmdText) {
    cliInput.value = '';
    executeCommand(cmdText);
    cliInput.focus();
  };

  // --- KEYBOARD & INPUT HANDLING ---
  cliInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const val = cliInput.value;
      cliInput.value = '';
      executeCommand(val);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0 && historyIndex > 0) {
        historyIndex--;
        cliInput.value = commandHistory[historyIndex];
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex < commandHistory.length - 1) {
        historyIndex++;
        cliInput.value = commandHistory[historyIndex];
      } else {
        historyIndex = commandHistory.length;
        cliInput.value = '';
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      handleTabCompletion();
    }
  });

  // Autocomplete
  function handleTabCompletion() {
    const val = cliInput.value.trimStart();
    const parts = val.split(/\s+/);
    const availableCmds = [
      'help', 'whoami', 'about', 'skills', 'jobs', 'experience',
      'projects', 'certs', 'certifications', 'contact', 'resume',
      'docker ps', 'kubectl get pods', 'terraform plan',
      'ls', 'cd', 'cat', 'pwd', 'clear', 'theme', 'history', 'neofetch', 'date', 'uptime'
    ];

    if (parts.length === 1) {
      const prefix = parts[0].toLowerCase();
      const matches = availableCmds.filter(c => c.startsWith(prefix));
      if (matches.length === 1) {
        cliInput.value = matches[0] + ' ';
      } else if (matches.length > 1) {
        // Show matching candidates
        const row = document.createElement('div');
        row.className = 'term-row';
        row.innerHTML = `<div style="color:var(--text-dim); font-size:12px;">${matches.join(' &nbsp; ')}</div>`;
        outputArea.appendChild(row);
        terminalBody.scrollTop = terminalBody.scrollHeight;
      }
    } else if (parts[0] === 'cd' || parts[0] === 'cat') {
      const prefix = parts[1] ? parts[1].toLowerCase() : '';
      const dirObj = getDirObject(currentDir);
      if (dirObj && dirObj.children) {
        const fileNames = Object.keys(dirObj.children);
        const matches = fileNames.filter(f => f.toLowerCase().startsWith(prefix));
        if (matches.length === 1) {
          cliInput.value = `${parts[0]} ${matches[0]}` + (dirObj.children[matches[0]].type === 'dir' ? '/' : ' ');
        } else if (matches.length > 1) {
          const row = document.createElement('div');
          row.className = 'term-row';
          row.innerHTML = `<div style="color:var(--color-dir); font-size:12px;">${matches.join(' &nbsp; ')}</div>`;
          outputArea.appendChild(row);
          terminalBody.scrollTop = terminalBody.scrollHeight;
        }
      }
    }
  }

  // --- INITIAL BOOT SEQUENCE ---
  window.addEventListener('DOMContentLoaded', () => {
    // Render Neofetch automatically on load
    const welcomeBlock = document.createElement('div');
    welcomeBlock.className = 'term-row';
    welcomeBlock.innerHTML = getNeofetchOutput();
    outputArea.appendChild(welcomeBlock);
    terminalBody.scrollTop = terminalBody.scrollHeight;
    cliInput.focus();
  });

})();
