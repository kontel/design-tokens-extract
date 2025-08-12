import { type NextRequest, NextResponse } from "next/server"
import { openai } from "@ai-sdk/openai"
import { generateObject } from "ai"
import { z } from "zod"

// Define the schema for design tokens with more flexibility
const DesignTokensSchema = z.object({
  variables: z
    .record(z.any())
    .refine((data) => typeof data === "object" && data !== null, { message: "Variables must be an object" }),
})

async function takeScreenshot(url: string): Promise<string> {
  try {
    // Using a screenshot service API
    const screenshotUrl = `https://api.screenshotone.com/take?access_key=demo&url=${encodeURIComponent(url)}&viewport_width=1200&viewport_height=800&device_scale_factor=1&format=png&cache=false`
    return screenshotUrl
  } catch (error) {
    console.error("Screenshot error:", error)
    return ""
  }
}

function sanitizeHtml(html: string): string {
  // Remove script tags and their content
  html = html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")

  // Remove style tags but keep their content for analysis
  const styleMatches = html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi)
  let styles = ""
  if (styleMatches) {
    styles = styleMatches
      .map((match) => {
        const content = match.replace(/<\/?style[^>]*>/gi, "")
        return content
      })
      .join("\n")
  }

  // Remove comments
  html = html.replace(/<!--[\s\S]*?-->/g, "")

  // Extract and clean head content
  const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)
  let headContent = ""
  if (headMatch) {
    headContent = headMatch[1].replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<!--[\s\S]*?-->/g, "")
  }

  // Extract and clean body content (first 3000 chars to avoid token limits)
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
  let bodyContent = ""
  if (bodyMatch) {
    bodyContent = bodyMatch[1]
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<!--[\s\S]*?-->/g, "")
      .substring(0, 3000)
  }

  return `STYLES:\n${styles}\n\nHEAD:\n${headContent}\n\nBODY (first 3000 chars):\n${bodyContent}`
}

async function fetchWebsiteContent(url: string): Promise<string> {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const html = await response.text()
    return sanitizeHtml(html)
  } catch (error) {
    console.error("Fetch error:", error)
    throw new Error("Failed to fetch website content")
  }
}

export async function POST(request: NextRequest) {
  try {
    const { url, useScreenshot } = await request.json()

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 })
    }

    // Validate URL format
    try {
      new URL(url)
    } catch {
      return NextResponse.json({ error: "Invalid URL format" }, { status: 400 })
    }

    // Fetch content and optionally screenshot
    const websiteContent = await fetchWebsiteContent(url)
    let screenshotUrl = ""

    if (useScreenshot) {
      screenshotUrl = await takeScreenshot(url)
    }

    // Prepare the prompt content
    let promptContent = `Analyze this website content and extract design tokens:

URL: ${url}

WEBSITE CONTENT:
${websiteContent}`

    if (useScreenshot && screenshotUrl) {
      promptContent += `

SCREENSHOT: Available for visual reference`
    }

    promptContent += `

Extract design tokens that match the EBThemeVariables specification. Focus on:
1. Typography (fonts, sizes, weights)
2. Colors (backgrounds, text, accents, borders)  
3. Spacing and layout (border radius, spacing units)
4. Component-specific styling

IMPORTANT: Only use these exact variable names - do not create new ones:
- Typography: fontFamily, headerFontFamily, buttonFontFamily, formLabelFontSize, formLabelLineHeight, formLabelFontWeight, buttonFontWeight, buttonFontSize, buttonLineHeight, buttonTextTransform, buttonLetterSpacing
- Colors: backgroundColor, foregroundColor, primaryColor, primaryHoverColor, primaryActiveColor, primaryForegroundColor, secondaryColor, destructiveColor, destructiveAccentColor, informativeColor, informativeAccentColor, warningColor, warningAccentColor, successColor, successAccentColor, mutedColor, mutedForegroundColor, cardColor, cardForegroundColor, popoverColor, popoverForegroundColor, alertColor, alertForegroundColor, accentColor, accentForegroundColor, borderColor, inputColor, inputBorderColor, ringColor
- Spacing: spacingUnit, borderRadius, inputBorderRadius, buttonBorderRadius, zIndexOverlay
- Component: primaryBorderWidth, secondaryBorderWidth, destructiveBorderWidth, primaryButtonFontWeight, secondaryButtonFontWeight, destructiveButtonFontWeight, shiftButtonOnActive

Return only tokens you can confidently identify from the actual website content using ONLY the variable names listed above.

RETURN FORMAT:
{
  "variables": {
    "fontFamily": "string value or omit",
    "primaryColor": "#hexcolor or omit",
    "backgroundColor": "#hexcolor or omit"
    // ... other approved tokens only
  }
}`

    // Generate design tokens using AI
    const messages = [
      {
        role: "user" as const,
        content:
          useScreenshot && screenshotUrl
            ? [
                { type: "text" as const, text: promptContent },
                { type: "image" as const, image: screenshotUrl },
              ]
            : promptContent,
      },
    ]

    console.log("Sending request to OpenAI...")

    const result = await generateObject({
      model: openai("gpt-5-mini"),
      system: `You are a design system expert specializing in extracting design tokens from websites. 

CRITICAL: You must respond with a JSON object that has this exact structure and ONLY these allowed variables:

{
  "variables": {
    // TYPOGRAPHY TOKENS (only these are allowed):
    "fontFamily": "string",
    "headerFontFamily": "string", 
    "buttonFontFamily": "string",
    "formLabelFontSize": "string",
    "formLabelLineHeight": "string",
    "formLabelFontWeight": "string",
    "buttonFontWeight": "string",
    "buttonFontSize": "string", 
    "buttonLineHeight": "string",
    "buttonTextTransform": "string",
    "buttonLetterSpacing": "string",

    // COLOR TOKENS (only these are allowed):
    "backgroundColor": "string",
    "foregroundColor": "string",
    "primaryColor": "string",
    "primaryHoverColor": "string",
    "primaryActiveColor": "string", 
    "primaryForegroundColor": "string",
    "secondaryColor": "string",
    "destructiveColor": "string",
    "destructiveAccentColor": "string",
    "informativeColor": "string",
    "informativeAccentColor": "string",
    "warningColor": "string",
    "warningAccentColor": "string",
    "successColor": "string",
    "successAccentColor": "string",
    "mutedColor": "string",
    "mutedForegroundColor": "string",
    "cardColor": "string",
    "cardForegroundColor": "string",
    "popoverColor": "string",
    "popoverForegroundColor": "string",
    "alertColor": "string",
    "alertForegroundColor": "string",
    "accentColor": "string",
    "accentForegroundColor": "string",
    "borderColor": "string",
    "inputColor": "string",
    "inputBorderColor": "string",
    "ringColor": "string",

    // SPACING & LAYOUT TOKENS (only these are allowed):
    "spacingUnit": "string",
    "borderRadius": "string",
    "inputBorderRadius": "string",
    "buttonBorderRadius": "string",
    "zIndexOverlay": "number",

    // COMPONENT-SPECIFIC TOKENS (only these are allowed):
    "primaryBorderWidth": "string",
    "secondaryBorderWidth": "string", 
    "destructiveBorderWidth": "string",
    "primaryButtonFontWeight": "string",
    "secondaryButtonFontWeight": "string",
    "destructiveButtonFontWeight": "string",
    "shiftButtonOnActive": "boolean"
  }
}

STRICT RULES:
1. DO NOT create any variables not listed above
2. DO NOT use variables like "focusOutlineColor", "pillCtaBorderWidth", "headerHeight", "fontSizeXs", etc.
3. Only use the exact variable names from the list above
4. Convert all colors to Hexadecimal format (e.g., "#RRGGBB")
5. Use rem units for sizes when possible (e.g., "0.875rem")
6. Only include tokens that you can confidently identify from the content
7. If a token cannot be determined, omit it entirely
8. Do not include any explanatory text, only return the JSON object

FORBIDDEN: Any variable names not in the approved list above will be rejected.`,
      messages,
      schema: DesignTokensSchema,
      maxRetries: 3,
    })

    console.log("OpenAI response received:", result.object)

    return NextResponse.json({
      tokens: result.object,
      url,
    })
  } catch (error) {
    console.error("API Error:", error)

    // More detailed error logging
    if (error instanceof Error) {
      console.error("Error details:", {
        message: error.message,
        stack: error.stack,
        name: error.name,
      })
      return NextResponse.json({ error: `${error.name}: ${error.message}` }, { status: 500 })
    }

    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 })
  }
}
