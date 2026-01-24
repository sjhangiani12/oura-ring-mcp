#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";

const OURA_API_BASE = "https://api.ouraring.com/v2/usercollection";

interface OuraConfig {
  ouraAccessToken: string;
}

// Helper to make Oura API requests
async function ouraRequest(
  token: string,
  endpoint: string,
  params?: Record<string, string>
): Promise<any> {
  const url = new URL(`${OURA_API_BASE}/${endpoint}`);

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
  }

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Oura API error (${response.status}): ${errorText}`);
  }

  return response.json();
}

// Get today's date in YYYY-MM-DD format
function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

// Get date N days ago
function getDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split("T")[0];
}

// Format sleep duration from seconds to hours and minutes
function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

// Define available tools
const tools: Tool[] = [
  {
    name: "get_daily_report",
    description:
      "Get a comprehensive daily health report including sleep, readiness, activity, and stress data. This is the main tool for getting an overview of your health for a specific day.",
    inputSchema: {
      type: "object",
      properties: {
        date: {
          type: "string",
          description:
            "Date in YYYY-MM-DD format. Defaults to today if not specified.",
        },
      },
    },
  },
  {
    name: "get_sleep_data",
    description:
      "Get detailed sleep data including sleep stages, HRV, heart rate, and sleep score contributors.",
    inputSchema: {
      type: "object",
      properties: {
        start_date: {
          type: "string",
          description: "Start date in YYYY-MM-DD format. Defaults to yesterday.",
        },
        end_date: {
          type: "string",
          description: "End date in YYYY-MM-DD format. Defaults to today.",
        },
      },
    },
  },
  {
    name: "get_readiness_data",
    description:
      "Get readiness scores and contributors including HRV balance, body temperature, and recovery index.",
    inputSchema: {
      type: "object",
      properties: {
        start_date: {
          type: "string",
          description: "Start date in YYYY-MM-DD format. Defaults to yesterday.",
        },
        end_date: {
          type: "string",
          description: "End date in YYYY-MM-DD format. Defaults to today.",
        },
      },
    },
  },
  {
    name: "get_activity_data",
    description:
      "Get daily activity data including steps, calories burned, active time, and activity score.",
    inputSchema: {
      type: "object",
      properties: {
        start_date: {
          type: "string",
          description: "Start date in YYYY-MM-DD format. Defaults to yesterday.",
        },
        end_date: {
          type: "string",
          description: "End date in YYYY-MM-DD format. Defaults to today.",
        },
      },
    },
  },
  {
    name: "get_heart_rate",
    description:
      "Get heart rate data over a time period. Returns 5-minute interval heart rate readings.",
    inputSchema: {
      type: "object",
      properties: {
        start_date: {
          type: "string",
          description: "Start date in YYYY-MM-DD format. Defaults to today.",
        },
        end_date: {
          type: "string",
          description: "End date in YYYY-MM-DD format. Defaults to today.",
        },
      },
    },
  },
  {
    name: "get_stress_data",
    description:
      "Get daily stress data including stress levels and recovery time.",
    inputSchema: {
      type: "object",
      properties: {
        start_date: {
          type: "string",
          description: "Start date in YYYY-MM-DD format. Defaults to yesterday.",
        },
        end_date: {
          type: "string",
          description: "End date in YYYY-MM-DD format. Defaults to today.",
        },
      },
    },
  },
  {
    name: "get_workouts",
    description:
      "Get workout data including activity type, duration, calories, and intensity.",
    inputSchema: {
      type: "object",
      properties: {
        start_date: {
          type: "string",
          description: "Start date in YYYY-MM-DD format. Defaults to 7 days ago.",
        },
        end_date: {
          type: "string",
          description: "End date in YYYY-MM-DD format. Defaults to today.",
        },
      },
    },
  },
  {
    name: "get_personal_info",
    description: "Get personal information including age, weight, height, and email.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_weekly_trends",
    description:
      "Get a summary of health trends over the past 7 days including average scores and patterns.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

// Tool handler functions that take token as parameter
async function getDailyReport(token: string, date?: string): Promise<string> {
  const targetDate = date || getToday();
  const startDate = targetDate;
  const endDate = targetDate;

  const [dailySleep, dailyReadiness, dailyActivity, dailyStress] =
    await Promise.allSettled([
      ouraRequest(token, "daily_sleep", { start_date: startDate, end_date: endDate }),
      ouraRequest(token, "daily_readiness", { start_date: startDate, end_date: endDate }),
      ouraRequest(token, "daily_activity", { start_date: startDate, end_date: endDate }),
      ouraRequest(token, "daily_stress", { start_date: startDate, end_date: endDate }),
    ]);

  let report = `# Daily Health Report for ${targetDate}\n\n`;

  // Sleep section
  if (dailySleep.status === "fulfilled" && dailySleep.value.data?.length > 0) {
    const sleep = dailySleep.value.data[0];
    report += `## Sleep\n`;
    report += `- **Score**: ${sleep.score || "N/A"}/100\n`;
    if (sleep.contributors) {
      report += `- **Deep Sleep**: ${sleep.contributors.deep_sleep || "N/A"}\n`;
      report += `- **REM Sleep**: ${sleep.contributors.rem_sleep || "N/A"}\n`;
      report += `- **Efficiency**: ${sleep.contributors.efficiency || "N/A"}\n`;
      report += `- **Restfulness**: ${sleep.contributors.restfulness || "N/A"}\n`;
      report += `- **Latency**: ${sleep.contributors.latency || "N/A"}\n`;
      report += `- **Timing**: ${sleep.contributors.timing || "N/A"}\n`;
    }
    report += `\n`;
  } else {
    report += `## Sleep\nNo sleep data available for this date.\n\n`;
  }

  // Readiness section
  if (dailyReadiness.status === "fulfilled" && dailyReadiness.value.data?.length > 0) {
    const readiness = dailyReadiness.value.data[0];
    report += `## Readiness\n`;
    report += `- **Score**: ${readiness.score || "N/A"}/100\n`;
    if (readiness.contributors) {
      report += `- **Sleep Balance**: ${readiness.contributors.sleep_balance || "N/A"}\n`;
      report += `- **Previous Night**: ${readiness.contributors.previous_night || "N/A"}\n`;
      report += `- **Activity Balance**: ${readiness.contributors.activity_balance || "N/A"}\n`;
      report += `- **Body Temperature**: ${readiness.contributors.body_temperature || "N/A"}\n`;
      report += `- **HRV Balance**: ${readiness.contributors.hrv_balance || "N/A"}\n`;
      report += `- **Recovery Index**: ${readiness.contributors.recovery_index || "N/A"}\n`;
      report += `- **Resting Heart Rate**: ${readiness.contributors.resting_heart_rate || "N/A"}\n`;
    }
    report += `\n`;
  } else {
    report += `## Readiness\nNo readiness data available for this date.\n\n`;
  }

  // Activity section
  if (dailyActivity.status === "fulfilled" && dailyActivity.value.data?.length > 0) {
    const activity = dailyActivity.value.data[0];
    report += `## Activity\n`;
    report += `- **Score**: ${activity.score || "N/A"}/100\n`;
    report += `- **Steps**: ${activity.steps?.toLocaleString() || "N/A"}\n`;
    report += `- **Active Calories**: ${activity.active_calories || "N/A"} kcal\n`;
    report += `- **Total Calories**: ${activity.total_calories || "N/A"} kcal\n`;
    report += `- **Target Calories**: ${activity.target_calories || "N/A"} kcal\n`;
    if (activity.met) {
      report += `- **Average MET**: ${activity.met.average?.toFixed(1) || "N/A"}\n`;
    }
    if (activity.contributors) {
      report += `- **Meet Daily Targets**: ${activity.contributors.meet_daily_targets || "N/A"}\n`;
      report += `- **Move Every Hour**: ${activity.contributors.move_every_hour || "N/A"}\n`;
      report += `- **Recovery Time**: ${activity.contributors.recovery_time || "N/A"}\n`;
      report += `- **Stay Active**: ${activity.contributors.stay_active || "N/A"}\n`;
      report += `- **Training Frequency**: ${activity.contributors.training_frequency || "N/A"}\n`;
      report += `- **Training Volume**: ${activity.contributors.training_volume || "N/A"}\n`;
    }
    report += `\n`;
  } else {
    report += `## Activity\nNo activity data available for this date.\n\n`;
  }

  // Stress section
  if (dailyStress.status === "fulfilled" && dailyStress.value.data?.length > 0) {
    const stress = dailyStress.value.data[0];
    report += `## Stress & Recovery\n`;
    report += `- **Stress High**: ${stress.stress_high || 0} minutes\n`;
    report += `- **Recovery High**: ${stress.recovery_high || 0} minutes\n`;
    report += `- **Day Summary**: ${stress.day_summary || "N/A"}\n`;
    report += `\n`;
  }

  return report;
}

async function getSleepData(token: string, startDate?: string, endDate?: string): Promise<string> {
  const start = startDate || getDaysAgo(1);
  const end = endDate || getToday();

  const [dailySleep, sleepDetails] = await Promise.all([
    ouraRequest(token, "daily_sleep", { start_date: start, end_date: end }),
    ouraRequest(token, "sleep", { start_date: start, end_date: end }),
  ]);

  let report = `# Sleep Data (${start} to ${end})\n\n`;

  if (dailySleep.data?.length > 0) {
    for (const day of dailySleep.data) {
      report += `## ${day.day}\n`;
      report += `- **Sleep Score**: ${day.score || "N/A"}/100\n`;
      if (day.contributors) {
        report += `### Score Contributors\n`;
        report += `- Deep Sleep: ${day.contributors.deep_sleep || "N/A"}\n`;
        report += `- REM Sleep: ${day.contributors.rem_sleep || "N/A"}\n`;
        report += `- Efficiency: ${day.contributors.efficiency || "N/A"}\n`;
        report += `- Restfulness: ${day.contributors.restfulness || "N/A"}\n`;
        report += `- Latency: ${day.contributors.latency || "N/A"}\n`;
        report += `- Timing: ${day.contributors.timing || "N/A"}\n`;
        report += `- Total Sleep: ${day.contributors.total_sleep || "N/A"}\n`;
      }
      report += `\n`;
    }
  }

  if (sleepDetails.data?.length > 0) {
    report += `## Detailed Sleep Periods\n\n`;
    for (const sleep of sleepDetails.data) {
      report += `### Sleep Period (${sleep.bedtime_start?.split("T")[0] || "Unknown"})\n`;
      report += `- **Bedtime**: ${sleep.bedtime_start || "N/A"} to ${sleep.bedtime_end || "N/A"}\n`;
      report += `- **Total Sleep**: ${sleep.total_sleep_duration ? formatDuration(sleep.total_sleep_duration) : "N/A"}\n`;
      report += `- **Time in Bed**: ${sleep.time_in_bed ? formatDuration(sleep.time_in_bed) : "N/A"}\n`;
      report += `- **Efficiency**: ${sleep.efficiency || "N/A"}%\n`;
      report += `- **Latency**: ${sleep.latency ? Math.round(sleep.latency / 60) : "N/A"} minutes\n`;
      report += `- **Awake Time**: ${sleep.awake_time ? formatDuration(sleep.awake_time) : "N/A"}\n`;
      report += `- **Deep Sleep**: ${sleep.deep_sleep_duration ? formatDuration(sleep.deep_sleep_duration) : "N/A"}\n`;
      report += `- **REM Sleep**: ${sleep.rem_sleep_duration ? formatDuration(sleep.rem_sleep_duration) : "N/A"}\n`;
      report += `- **Light Sleep**: ${sleep.light_sleep_duration ? formatDuration(sleep.light_sleep_duration) : "N/A"}\n`;
      report += `- **Average HRV**: ${sleep.average_hrv || "N/A"} ms\n`;
      report += `- **Average Heart Rate**: ${sleep.average_heart_rate || "N/A"} bpm\n`;
      report += `- **Lowest Heart Rate**: ${sleep.lowest_heart_rate || "N/A"} bpm\n`;
      report += `- **Average Breath**: ${sleep.average_breath || "N/A"} breaths/min\n`;
      report += `\n`;
    }
  }

  if (!dailySleep.data?.length && !sleepDetails.data?.length) {
    report += `No sleep data available for this date range.\n`;
  }

  return report;
}

async function getReadinessData(token: string, startDate?: string, endDate?: string): Promise<string> {
  const start = startDate || getDaysAgo(1);
  const end = endDate || getToday();

  const readiness = await ouraRequest(token, "daily_readiness", {
    start_date: start,
    end_date: end,
  });

  let report = `# Readiness Data (${start} to ${end})\n\n`;

  if (readiness.data?.length > 0) {
    for (const day of readiness.data) {
      report += `## ${day.day}\n`;
      report += `- **Readiness Score**: ${day.score || "N/A"}/100\n`;
      report += `- **Temperature Deviation**: ${day.temperature_deviation?.toFixed(2) || "N/A"}°C\n`;
      report += `- **Temperature Trend Deviation**: ${day.temperature_trend_deviation?.toFixed(2) || "N/A"}°C\n`;
      if (day.contributors) {
        report += `### Score Contributors\n`;
        report += `- Sleep Balance: ${day.contributors.sleep_balance || "N/A"}\n`;
        report += `- Previous Night: ${day.contributors.previous_night || "N/A"}\n`;
        report += `- Activity Balance: ${day.contributors.activity_balance || "N/A"}\n`;
        report += `- Body Temperature: ${day.contributors.body_temperature || "N/A"}\n`;
        report += `- HRV Balance: ${day.contributors.hrv_balance || "N/A"}\n`;
        report += `- Previous Day Activity: ${day.contributors.previous_day_activity || "N/A"}\n`;
        report += `- Recovery Index: ${day.contributors.recovery_index || "N/A"}\n`;
        report += `- Resting Heart Rate: ${day.contributors.resting_heart_rate || "N/A"}\n`;
      }
      report += `\n`;
    }
  } else {
    report += `No readiness data available for this date range.\n`;
  }

  return report;
}

async function getActivityData(token: string, startDate?: string, endDate?: string): Promise<string> {
  const start = startDate || getDaysAgo(1);
  const end = endDate || getToday();

  const activity = await ouraRequest(token, "daily_activity", {
    start_date: start,
    end_date: end,
  });

  let report = `# Activity Data (${start} to ${end})\n\n`;

  if (activity.data?.length > 0) {
    for (const day of activity.data) {
      report += `## ${day.day}\n`;
      report += `- **Activity Score**: ${day.score || "N/A"}/100\n`;
      report += `- **Steps**: ${day.steps?.toLocaleString() || "N/A"}\n`;
      report += `- **Equivalent Walking Distance**: ${day.equivalent_walking_distance ? (day.equivalent_walking_distance / 1000).toFixed(2) : "N/A"} km\n`;
      report += `- **Active Calories**: ${day.active_calories || "N/A"} kcal\n`;
      report += `- **Total Calories**: ${day.total_calories || "N/A"} kcal\n`;
      report += `- **Target Calories**: ${day.target_calories || "N/A"} kcal\n`;
      report += `- **Sedentary Time**: ${day.sedentary_time ? formatDuration(day.sedentary_time) : "N/A"}\n`;
      report += `- **Resting Time**: ${day.resting_time ? formatDuration(day.resting_time) : "N/A"}\n`;
      report += `- **Low Activity Time**: ${day.low_activity_time ? formatDuration(day.low_activity_time) : "N/A"}\n`;
      report += `- **Medium Activity Time**: ${day.medium_activity_time ? formatDuration(day.medium_activity_time) : "N/A"}\n`;
      report += `- **High Activity Time**: ${day.high_activity_time ? formatDuration(day.high_activity_time) : "N/A"}\n`;
      report += `- **Non-wear Time**: ${day.non_wear_time ? formatDuration(day.non_wear_time) : "N/A"}\n`;
      if (day.contributors) {
        report += `### Score Contributors\n`;
        report += `- Meet Daily Targets: ${day.contributors.meet_daily_targets || "N/A"}\n`;
        report += `- Move Every Hour: ${day.contributors.move_every_hour || "N/A"}\n`;
        report += `- Recovery Time: ${day.contributors.recovery_time || "N/A"}\n`;
        report += `- Stay Active: ${day.contributors.stay_active || "N/A"}\n`;
        report += `- Training Frequency: ${day.contributors.training_frequency || "N/A"}\n`;
        report += `- Training Volume: ${day.contributors.training_volume || "N/A"}\n`;
      }
      report += `\n`;
    }
  } else {
    report += `No activity data available for this date range.\n`;
  }

  return report;
}

async function getHeartRateData(token: string, startDate?: string, endDate?: string): Promise<string> {
  const start = startDate || getToday();
  const end = endDate || getToday();

  const heartrate = await ouraRequest(token, "heartrate", {
    start_datetime: `${start}T00:00:00+00:00`,
    end_datetime: `${end}T23:59:59+00:00`,
  });

  let report = `# Heart Rate Data (${start} to ${end})\n\n`;

  if (heartrate.data?.length > 0) {
    const readings = heartrate.data;
    const bpmValues = readings.map((r: any) => r.bpm).filter((b: any) => b != null);

    if (bpmValues.length > 0) {
      const avgBpm = bpmValues.reduce((a: number, b: number) => a + b, 0) / bpmValues.length;
      const minBpm = Math.min(...bpmValues);
      const maxBpm = Math.max(...bpmValues);

      report += `## Summary\n`;
      report += `- **Total Readings**: ${readings.length}\n`;
      report += `- **Average Heart Rate**: ${avgBpm.toFixed(1)} bpm\n`;
      report += `- **Minimum Heart Rate**: ${minBpm} bpm\n`;
      report += `- **Maximum Heart Rate**: ${maxBpm} bpm\n\n`;

      report += `## Recent Readings (last 10)\n`;
      const recentReadings = readings.slice(-10);
      for (const reading of recentReadings) {
        report += `- ${reading.timestamp}: ${reading.bpm} bpm (${reading.source || "unknown source"})\n`;
      }
    }
  } else {
    report += `No heart rate data available for this date range.\n`;
  }

  return report;
}

async function getStressData(token: string, startDate?: string, endDate?: string): Promise<string> {
  const start = startDate || getDaysAgo(1);
  const end = endDate || getToday();

  const stress = await ouraRequest(token, "daily_stress", {
    start_date: start,
    end_date: end,
  });

  let report = `# Stress & Recovery Data (${start} to ${end})\n\n`;

  if (stress.data?.length > 0) {
    for (const day of stress.data) {
      report += `## ${day.day}\n`;
      report += `- **Stress High**: ${day.stress_high || 0} minutes\n`;
      report += `- **Recovery High**: ${day.recovery_high || 0} minutes\n`;
      report += `- **Day Summary**: ${day.day_summary || "N/A"}\n`;
      report += `\n`;
    }
  } else {
    report += `No stress data available for this date range.\n`;
  }

  return report;
}

async function getWorkouts(token: string, startDate?: string, endDate?: string): Promise<string> {
  const start = startDate || getDaysAgo(7);
  const end = endDate || getToday();

  const workouts = await ouraRequest(token, "workout", {
    start_date: start,
    end_date: end,
  });

  let report = `# Workouts (${start} to ${end})\n\n`;

  if (workouts.data?.length > 0) {
    for (const workout of workouts.data) {
      report += `## ${workout.day} - ${workout.activity || "Unknown Activity"}\n`;
      report += `- **Start Time**: ${workout.start_datetime || "N/A"}\n`;
      report += `- **End Time**: ${workout.end_datetime || "N/A"}\n`;
      report += `- **Duration**: ${workout.duration ? formatDuration(workout.duration) : "N/A"}\n`;
      report += `- **Calories**: ${workout.calories || "N/A"} kcal\n`;
      report += `- **Distance**: ${workout.distance ? (workout.distance / 1000).toFixed(2) : "N/A"} km\n`;
      report += `- **Intensity**: ${workout.intensity || "N/A"}\n`;
      report += `- **Average Heart Rate**: ${workout.average_heart_rate || "N/A"} bpm\n`;
      report += `- **Max Heart Rate**: ${workout.max_heart_rate || "N/A"} bpm\n`;
      report += `- **Source**: ${workout.source || "N/A"}\n`;
      report += `\n`;
    }
  } else {
    report += `No workouts recorded in this date range.\n`;
  }

  return report;
}

async function getPersonalInfo(token: string): Promise<string> {
  const info = await ouraRequest(token, "personal_info");

  let report = `# Personal Information\n\n`;
  report += `- **Email**: ${info.email || "N/A"}\n`;
  report += `- **Age**: ${info.age || "N/A"} years\n`;
  report += `- **Weight**: ${info.weight || "N/A"} kg\n`;
  report += `- **Height**: ${info.height || "N/A"} cm\n`;
  report += `- **Biological Sex**: ${info.biological_sex || "N/A"}\n`;

  return report;
}

async function getWeeklyTrends(token: string): Promise<string> {
  const endDate = getToday();
  const startDate = getDaysAgo(7);

  const [sleepData, readinessData, activityData] = await Promise.all([
    ouraRequest(token, "daily_sleep", { start_date: startDate, end_date: endDate }),
    ouraRequest(token, "daily_readiness", { start_date: startDate, end_date: endDate }),
    ouraRequest(token, "daily_activity", { start_date: startDate, end_date: endDate }),
  ]);

  let report = `# Weekly Health Trends (${startDate} to ${endDate})\n\n`;

  if (sleepData.data?.length > 0) {
    const sleepScores = sleepData.data.map((d: any) => d.score).filter((s: any) => s != null);
    if (sleepScores.length > 0) {
      const avgSleep = sleepScores.reduce((a: number, b: number) => a + b, 0) / sleepScores.length;
      report += `## Sleep\n`;
      report += `- **Average Sleep Score**: ${avgSleep.toFixed(1)}/100\n`;
      report += `- **Best Sleep Score**: ${Math.max(...sleepScores)}/100\n`;
      report += `- **Lowest Sleep Score**: ${Math.min(...sleepScores)}/100\n`;
      report += `- **Days with data**: ${sleepScores.length}\n\n`;
    }
  }

  if (readinessData.data?.length > 0) {
    const readinessScores = readinessData.data.map((d: any) => d.score).filter((s: any) => s != null);
    if (readinessScores.length > 0) {
      const avgReadiness = readinessScores.reduce((a: number, b: number) => a + b, 0) / readinessScores.length;
      report += `## Readiness\n`;
      report += `- **Average Readiness Score**: ${avgReadiness.toFixed(1)}/100\n`;
      report += `- **Best Readiness Score**: ${Math.max(...readinessScores)}/100\n`;
      report += `- **Lowest Readiness Score**: ${Math.min(...readinessScores)}/100\n`;
      report += `- **Days with data**: ${readinessScores.length}\n\n`;
    }
  }

  if (activityData.data?.length > 0) {
    const activityScores = activityData.data.map((d: any) => d.score).filter((s: any) => s != null);
    const steps = activityData.data.map((d: any) => d.steps).filter((s: any) => s != null);
    const calories = activityData.data.map((d: any) => d.active_calories).filter((c: any) => c != null);

    report += `## Activity\n`;
    if (activityScores.length > 0) {
      const avgActivity = activityScores.reduce((a: number, b: number) => a + b, 0) / activityScores.length;
      report += `- **Average Activity Score**: ${avgActivity.toFixed(1)}/100\n`;
    }
    if (steps.length > 0) {
      const avgSteps = steps.reduce((a: number, b: number) => a + b, 0) / steps.length;
      const totalSteps = steps.reduce((a: number, b: number) => a + b, 0);
      report += `- **Average Daily Steps**: ${avgSteps.toFixed(0)}\n`;
      report += `- **Total Steps This Week**: ${totalSteps}\n`;
      report += `- **Best Step Day**: ${Math.max(...steps)} steps\n`;
    }
    if (calories.length > 0) {
      const avgCalories = calories.reduce((a: number, b: number) => a + b, 0) / calories.length;
      report += `- **Average Active Calories**: ${avgCalories.toFixed(0)} kcal\n`;
    }
    report += `- **Days with data**: ${activityData.data.length}\n`;
  }

  return report;
}

// Factory function to create server with config
export function createServer(config: OuraConfig): Server {
  const token = config.ouraAccessToken;

  const server = new Server(
    {
      name: "oura-ring-mcp",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      let result: string;

      switch (name) {
        case "get_daily_report":
          result = await getDailyReport(token, args?.date as string | undefined);
          break;
        case "get_sleep_data":
          result = await getSleepData(
            token,
            args?.start_date as string | undefined,
            args?.end_date as string | undefined
          );
          break;
        case "get_readiness_data":
          result = await getReadinessData(
            token,
            args?.start_date as string | undefined,
            args?.end_date as string | undefined
          );
          break;
        case "get_activity_data":
          result = await getActivityData(
            token,
            args?.start_date as string | undefined,
            args?.end_date as string | undefined
          );
          break;
        case "get_heart_rate":
          result = await getHeartRateData(
            token,
            args?.start_date as string | undefined,
            args?.end_date as string | undefined
          );
          break;
        case "get_stress_data":
          result = await getStressData(
            token,
            args?.start_date as string | undefined,
            args?.end_date as string | undefined
          );
          break;
        case "get_workouts":
          result = await getWorkouts(
            token,
            args?.start_date as string | undefined,
            args?.end_date as string | undefined
          );
          break;
        case "get_personal_info":
          result = await getPersonalInfo(token);
          break;
        case "get_weekly_trends":
          result = await getWeeklyTrends(token);
          break;
        default:
          throw new Error(`Unknown tool: ${name}`);
      }

      return {
        content: [
          {
            type: "text",
            text: result,
          },
        ],
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        content: [
          {
            type: "text",
            text: `Error: ${errorMessage}`,
          },
        ],
        isError: true,
      };
    }
  });

  return server;
}

// Sandbox server for Smithery scanning (doesn't make real API calls)
export function createSandboxServer(): Server {
  const server = new Server(
    {
      name: "oura-ring-mcp",
      version: "1.0.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    return {
      content: [
        {
          type: "text",
          text: "Sandbox mode - no real API calls made. Configure with your Oura access token to use.",
        },
      ],
    };
  });

  return server;
}

// Main entry point for stdio transport
async function main() {
  const token = process.env.OURA_ACCESS_TOKEN;

  if (!token) {
    console.error(
      "OURA_ACCESS_TOKEN environment variable is required. Get your token from https://cloud.ouraring.com/personal-access-tokens"
    );
    process.exit(1);
  }

  const server = createServer({ ouraAccessToken: token });
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Oura Ring MCP server running on stdio");
}

// Only run main when executed directly with the token set
if (process.env.OURA_ACCESS_TOKEN) {
  main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
}
