import { Request, Response, NextFunction } from "express";
import { z } from "zod";

export interface ValidateRequestSchemas {
  body?: z.ZodType;
  query?: z.ZodType;
  params?: z.ZodType;
}

export interface ValidationIssueDetail {
  field: string;
  message: string;
}

function formatZodIssues(
  issues: z.core.$ZodIssue[],
  source: "body" | "query" | "params",
): ValidationIssueDetail[] {
  return issues.map((issue) => ({
    field:
      issue.path.length > 0
        ? issue.path.map((segment) => String(segment)).join(".")
        : source,
    message: issue.message,
  }));
}

export function validateRequest(schemas: ValidateRequestSchemas) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const details: ValidationIssueDetail[] = [];

    let parsedBody: unknown;
    let parsedQuery: unknown;
    let parsedParams: unknown;

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        details.push(...formatZodIssues(result.error.issues, "params"));
      } else {
        parsedParams = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        details.push(...formatZodIssues(result.error.issues, "query"));
      } else {
        parsedQuery = result.data;
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        details.push(...formatZodIssues(result.error.issues, "body"));
      } else {
        parsedBody = result.data;
      }
    }

    if (details.length > 0) {
      res.status(400).json({
        success: false,
        code: "VALIDATION_ERROR",
        error: "Dados de entrada inválidos.",
        details,
      });
      return;
    }

    if (schemas.params) {
      Object.defineProperty(req, "params", {
        value: parsedParams,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }

    if (schemas.query) {
      Object.defineProperty(req, "query", {
        value: parsedQuery,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    }

    if (schemas.body) {
      req.body = parsedBody;
    }

    next();
  };
}
