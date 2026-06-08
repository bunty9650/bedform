/**
 * GOOGLE APPS SCRIPT WEB APP BACKEND FOR B.ED REGISTRATION FORM
 * 
 * INSTRUCTIONS:
 * 1. Go to https://script.google.com/ and create a new project.
 * 2. Delete any existing code in Code.gs and paste this code.
 * 3. Click "Save project" (Disk icon).
 * 4. Click "Deploy" (top right) -> "New deployment".
 * 5. Select type "Web app".
 * 6. Set "Execute as" to "Me" (your Google account).
 * 7. Set "Who has access" to "Anyone" (critical so the website can submit to it).
 * 8. Click "Deploy" and authorize the script permissions.
 * 9. Copy the "Web app URL" and paste it into index.html inside the GOOGLE_SCRIPT_URL variable.
 */

const TARGET_FOLDER_ID = "1KYJghuPL6pYDKe7sVuxcvPtQAqFNFq01";

function doPost(e) {
  try {
    // Parse JSON payload (submitted as text/plain to bypass browser CORS preflight limitations)
    const payload = JSON.parse(e.postData.contents);
    
    const applicantName = payload.name_of_applicant || "Unknown_Student";
    const mobileNo = payload.mobile_no || "0000000000";
    const folderName = applicantName.trim().replace(/\s+/g, "_") + "_" + mobileNo.trim();
    
    // 1. Access the target parent Google Drive folder
    const parentFolder = DriveApp.getFolderById(TARGET_FOLDER_ID);
    
    // 2. Create a subfolder for the applicant
    const studentFolder = parentFolder.createFolder(folderName);
    
    // 3. Save uploaded document files (convert Base64 back to binary blobs)
    if (payload.files && Array.isArray(payload.files)) {
      payload.files.forEach(fileObj => {
        if (fileObj.base64Data && fileObj.fileName) {
          // Extract base64 content by removing data:image/...;base64, header
          const base64DataClean = fileObj.base64Data.split(",")[1];
          const decodedBlob = Utilities.newBlob(
            Utilities.base64Decode(base64DataClean),
            fileObj.fileType || "application/octet-stream",
            fileObj.fileName
          );
          studentFolder.createFile(decodedBlob);
        }
      });
    }
    
    // 4. Generate and save registration details inside the student folder
    let detailsContent = "==================================================\n";
    detailsContent += "   B.ED ONLINE REGISTRATION DETAILS (2026-28)     \n";
    detailsContent += "==================================================\n\n";
    
    for (const key in payload.fields) {
      if (payload.fields.hasOwnProperty(key)) {
        const fieldLabel = key.replace(/_/g, " ").toUpperCase();
        const fieldValue = payload.fields[key];
        detailsContent += `${fieldLabel}: ${fieldValue}\n`;
      }
    }
    
    studentFolder.createFile("registration_details.txt", detailsContent, "text/plain");
    
    // 5. Return success JSON response to browser
    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      message: "Registration and documents successfully saved to Google Drive!",
      folderUrl: studentFolder.getUrl()
    }))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeader("Access-Control-Allow-Origin", "*");
    
  } catch (error) {
    // Return error message to browser if script execution fails
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    }))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeader("Access-Control-Allow-Origin", "*");
  }
}

// Handle CORS OPTIONS requests if sent by client
function doOptions(e) {
  return ContentService.createTextOutput("")
    .setMimeType(ContentService.MimeType.TEXT)
    .setHeader("Access-Control-Allow-Origin", "*")
    .setHeader("Access-Control-Allow-Methods", "POST, OPTIONS")
    .setHeader("Access-Control-Allow-Headers", "Content-Type");
}
