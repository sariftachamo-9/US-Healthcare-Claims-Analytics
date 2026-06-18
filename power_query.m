# Power Query (M) script for data cleaning
let
    Source = Csv.Document(File.Contents("a:/US Health Care/dataset/healthcare_claims.csv"),[Delimiter=",", Columns=11, Encoding=1252, QuoteStyle=QuoteStyle.None]),
    PromoteHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    ChangeTypes = Table.TransformColumnTypes(PromoteHeaders,{"PatientID", type text}, {"Age", Int64.Type}, {"Gender", type text}, {"State", type text}, {"Disease", type text}, {"Hospital", type text}, {"AdmissionDate", type date}, {"DischargeDate", type date}, {"TreatmentCost", type number}, {"InsuranceCovered", type number}, {"Outcome", type text}),
    RemoveNulls = Table.SelectRows(ChangeTypes, each ([PatientID] <> null)),
    AddStayDuration = Table.AddColumn(RemoveNulls, "StayDuration", each Duration.Days([DischargeDate] - [AdmissionDate]), Int64.Type),
    TrimText = Table.TransformColumns(AddStayDuration, {{"Gender", Text.Trim, type text}, {"State", Text.Trim, type text}, {"Disease", Text.Trim, type text}, {"Hospital", Text.Trim, type text}, {"Outcome", Text.Trim, type text}})
in
    TrimText
