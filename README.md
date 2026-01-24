# Oura Ring MCP Server

An MCP (Model Context Protocol) server that connects to your Oura Ring to provide health data including sleep, readiness, activity, heart rate, stress, and workout information.

## Features

- **Daily Health Report**: Comprehensive overview of sleep, readiness, activity, and stress for any day
- **Sleep Data**: Detailed sleep stages, HRV, heart rate during sleep, efficiency metrics
- **Readiness Data**: Recovery scores with contributing factors like HRV balance and body temperature
- **Activity Data**: Steps, calories, active time breakdowns
- **Heart Rate**: 5-minute interval heart rate readings
- **Stress Data**: Daily stress and recovery minutes
- **Workouts**: Exercise sessions with duration, calories, and intensity
- **Weekly Trends**: 7-day summary of health patterns

## Prerequisites

1. An Oura Ring (Gen 3 or Ring 4 with active membership)
2. An Oura Personal Access Token from [https://cloud.ouraring.com/personal-access-tokens](https://cloud.ouraring.com/personal-access-tokens)

## Installation

### Local Development

```bash
# Clone the repository
cd oura-ring-mcp

# Install dependencies
npm install

# Build the project
npm run build

# Set your Oura access token
export OURA_ACCESS_TOKEN="your_token_here"

# Run the server
npm start
```

### Deploy to Smithery

1. Install the Smithery CLI:
   ```bash
   npm install -g @smithery/cli
   ```

2. Login to Smithery:
   ```bash
   smithery login
   ```

3. Build the project:
   ```bash
   npm run build
   ```

4. Deploy:
   ```bash
   smithery deploy
   ```

The server will be available on Smithery and users can configure it with their own Oura access token.

## Available Tools

| Tool | Description |
|------|-------------|
| `get_daily_report` | Comprehensive daily health report (sleep, readiness, activity, stress) |
| `get_sleep_data` | Detailed sleep data with stages, HRV, and heart rate |
| `get_readiness_data` | Readiness scores and contributors |
| `get_activity_data` | Daily activity including steps, calories, active time |
| `get_heart_rate` | Heart rate readings over a time period |
| `get_stress_data` | Daily stress and recovery data |
| `get_workouts` | Workout sessions with metrics |
| `get_personal_info` | User profile information |
| `get_weekly_trends` | 7-day health trend summary |

## Example Usage

Once connected via an MCP client (like Claude Desktop or any MCP-compatible AI):

- "Get my health report for today"
- "Show me my sleep data from the last week"
- "What are my weekly health trends?"
- "How was my readiness yesterday?"
- "Show me my workouts from this month"

## Configuration

### Environment Variables

- `OURA_ACCESS_TOKEN` (required): Your Oura Ring Personal Access Token

### Smithery Configuration

The `smithery.yaml` file configures the server for Smithery deployment. Users will be prompted to enter their Oura access token when connecting.

## Getting Your Oura Access Token

1. Go to [https://cloud.ouraring.com/personal-access-tokens](https://cloud.ouraring.com/personal-access-tokens)
2. Log in with your Oura account
3. Click "Create New Personal Access Token"
4. Give it a name (e.g., "MCP Server")
5. Copy the token and use it when configuring the MCP server

**Note**: Keep your access token secure and never share it publicly.

## License

MIT
