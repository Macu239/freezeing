CREATE TYPE "public"."verdict" AS ENUM('pending', 'llm_valid', 'llm_invalid', 'approved', 'rejected');--> statement-breakpoint
CREATE TABLE "aliases" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "aliases_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"answer_id" integer NOT NULL,
	"question_id" integer NOT NULL,
	"alias" text NOT NULL,
	"normalized" text NOT NULL,
	"pinyin" text,
	CONSTRAINT "aliases_question_id_normalized_unique" UNIQUE("question_id","normalized")
);
--> statement-breakpoint
CREATE TABLE "answers" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "answers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"question_id" integer NOT NULL,
	"canonical" text NOT NULL,
	"prior" double precision NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"approved" boolean DEFAULT false NOT NULL,
	CONSTRAINT "answers_id_question_id_unique" UNIQUE("id","question_id")
);
--> statement-breakpoint
CREATE TABLE "misses" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "misses_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"question_id" integer NOT NULL,
	"guess" text NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	"verdict" "verdict" DEFAULT 'pending' NOT NULL,
	"suggested_answer_id" integer,
	CONSTRAINT "misses_question_id_guess_unique" UNIQUE("question_id","guess")
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "questions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"text" text NOT NULL,
	"date" date,
	"slot" smallint,
	"total" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "questions_date_slot_unique" UNIQUE("date","slot"),
	CONSTRAINT "date_slot_together" CHECK (("questions"."date" IS NULL) = ("questions"."slot" IS NULL)),
	CONSTRAINT "slot_range" CHECK ("questions"."slot" BETWEEN 1 AND 3)
);
--> statement-breakpoint
ALTER TABLE "aliases" ADD CONSTRAINT "aliases_answer_id_question_id_answers_id_question_id_fk" FOREIGN KEY ("answer_id","question_id") REFERENCES "public"."answers"("id","question_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answers" ADD CONSTRAINT "answers_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "misses" ADD CONSTRAINT "misses_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "misses" ADD CONSTRAINT "misses_suggested_answer_id_answers_id_fk" FOREIGN KEY ("suggested_answer_id") REFERENCES "public"."answers"("id") ON DELETE set null ON UPDATE no action;