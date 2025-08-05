import { type NextRequest, NextResponse } from "next/server"
import { anthropic } from "@ai-sdk/anthropic"
import { generateObject } from "ai"
import { z } from "zod"

// Define the schema for design tokens
const DesignTokensSchema = z.object({
  variables: z.object({
    // Typography
    fontFamily: z.string().optional(),
    headerFontFamily: z.string().optional(),
    buttonFontFamily: z.string().optional(),
    formLabelFontSize: z.string().optional(),
    formLabelLineHeight: z.string().optional(),
    formLabelFontWeight: z.string().optional(),
    buttonFontWeight: z.string().optional(),
    buttonFontSize: z.string().optional(),
    buttonLineHeight: z.string().optional(),
    buttonTextTransform: z.string().optional(),
    buttonLetterSpacing: z.string().optional(),

    // Colors
    backgroundColor: z.string().optional(),
    foregroundColor: z.string().optional(),
    primaryColor: z.string().optional(),
    primaryHoverColor: z.string().optional(),
    primaryActiveColor: z.string().optional(),
    primaryForegroundColor: z.string().optional(),
    secondaryColor: z.string().optional(),
    destructiveColor: z.string().optional(),
    destructiveAccentColor: z.string().optional(),
    informativeColor: z.string().optional(),
    informativeAccentColor: z.string().optional(),
    warningColor: z.string().optional(),
    warningAccentColor: z.string().optional(),
    successColor: z.string().optional(),
    successAccentColor: z.string().optional(),
    mutedColor: z.string().optional(),
    mutedForegroundColor: z.string().optional(),
    cardColor: z.string().optional(),
    cardForegroundColor: z.string().optional(),
    popoverColor: z.string().optional(),
    popoverForegroundColor: z.string().optional(),
    alertColor: z.string().optional(),
    alertForegroundColor: z.string().optional(),
    accentColor: z.string().optional(),
    accentForegroundColor: z.string().optional(),
    borderColor: z.string().optional(),
    inputColor: z.string().optional(),
    inputBorderColor: z.string().optional(),
    ringColor: z.string().optional(),

    // Spacing and Layout
    spacingUnit: z.string().optional(),
    borderRadius: z.string().optional(),
    inputBorderRadius: z.string().optional(),
    buttonBorderRadius: z.string().optional(),
    zIndexOverlay: z.number().optional(),

    // Component-specific
    primaryBorderWidth: z.string().optional(),
    secondaryBorderWidth: z.string().optional(),
    destructiveBorderWidth: z.string().optional(),
    primaryButtonFontWeight: z.string().optional(),
    secondaryButtonFontWeight: z.string().optional(),
    destructiveButtonFontWeight: z.string().optional(),
    shiftButtonOnActive: z.boolean().optional(),
  }),
})

// Removed takeScreenshot function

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

    // Extract relevant parts of the HTML (head, styles, etc.)
    const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)
    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)

    let extractedContent = ""

    if (headMatch) {
      extractedContent += `HEAD SECTION:\n${headMatch[1]}\n\n`
    }

    if (bodyMatch) {
      // Get first 5000 characters of body to avoid token limits
      const bodyContent = bodyMatch[1].substring(0, 5000)
      extractedContent += `BODY SECTION (first 5000 chars):\n${bodyContent}\n\n`
    }

    return extractedContent
  } catch (error) {
    console.error("Fetch error:", error)
    throw new Error("Failed to fetch website content")
  }
}

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json()

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 })
    }

    // Validate URL format
    try {
      new URL(url)
    } catch {
      return NextResponse.json({ error: "Invalid URL format" }, { status: 400 })
    }

    // Fetch content (removed screenshot)
    const websiteContent = await fetchWebsiteContent(url)

    // Generate design tokens using AI
    const result = await generateObject({
      model: anthropic("claude-sonnet-4-20250514"), // Updated model name
      system: `You are a design system expert specializing in extracting design tokens from websites. Your task is to analyze website content and extract comprehensive design tokens that match the EBThemeVariables specification.

IMPORTANT GUIDELINES:
1. Analyze the provided website HTML/CSS content carefully
2. Extract actual values used in the website, not generic defaults
3. Convert all colors to Hexadecimal format (e.g., "#RRGGBB")
4. Use rem units for sizes when possible (e.g., "0.875rem")
5. Only include tokens that you can confidently identify from the content
6. If a token cannot be determined, omit it rather than guessing

DESIGN TOKEN CATEGORIES TO EXTRACT:

TYPOGRAPHY TOKENS:
- fontFamily: Primary font stack (look for font-family in CSS or web fonts)
- headerFontFamily: Font used for headings (h1-h6)
- buttonFontFamily: Font used for buttons
- formLabelFontSize: Size of form labels
- buttonFontWeight: Weight of button text
- buttonFontSize: Size of button text

COLOR TOKENS:
- backgroundColor: Main page background color
- foregroundColor: Primary text color
- primaryColor: Main brand/accent color (often used for CTAs)
- secondaryColor: Secondary UI color
- borderColor: Color used for borders and dividers
- inputColor: Background color of form inputs
- inputBorderColor: Border color of form inputs
- mutedColor: Subtle background colors
- mutedForegroundColor: Subtle text colors

SPACING & LAYOUT TOKENS:
- borderRadius: Corner rounding used throughout
- spacingUnit: Base spacing unit (often 4px or 0.25rem)

Focus on extracting tokens that are actually visible and used in the website design. Be precise and only include values you can confidently identify.`,
      prompt: `Analyze this website content and extract design tokens:

URL: ${url}

WEBSITE CONTENT:
${websiteContent}

Extract design tokens that match the EBThemeVariables specification. Focus on:
1. Typography (fonts, sizes, weights)
2. Colors (backgrounds, text, accents, borders)
3. Spacing and layout (border radius, spacing units)
4. Component-specific styling

Return only tokens you can confidently identify from the actual website content.`,
      schema: DesignTokensSchema,
      maxRetries: 2,
    })

    return NextResponse.json({
      tokens: result.object,
      // Removed screenshotUrl from response
      url,
    })
  } catch (error) {
    console.error("API Error:", error)

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ error: "An unexpected error occurred" }, { status: 500 })
  }
}
